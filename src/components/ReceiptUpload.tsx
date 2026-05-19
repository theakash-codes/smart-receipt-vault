import React, { useState, useRef, useEffect } from 'react';
import { Upload, Camera, FileText, Loader2, Sparkles, AlertCircle, StopCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { useData } from '../hooks/useData';
import { processReceiptImage, extractRawText, terminateWorker } from '../lib/receipt-processor';
import { analyzeReceiptText } from '../lib/gemini';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Category } from '../types';
import { toast } from 'sonner';
import { format, addMonths } from 'date-fns';

interface UploadProps {
  onClose: () => void;
  initialScanMode?: 'receipt' | 'warranty';
}

export const ReceiptUpload: React.FC<UploadProps> = ({ onClose, initialScanMode = 'receipt' }) => {
  const { addReceipt } = useData();
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMode, setScanMode] = useState<'receipt' | 'warranty'>(initialScanMode);
  const [lastProcessedText, setLastProcessedText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [formData, setFormData] = useState<any>({
    productName: '',
    merchantName: '',
    purchaseDate: format(new Date(), 'yyyy-MM-dd'),
    price: '',
    currency: 'INR',
    category: 'Others',
    warrantyPeriodMonths: '12',
    warrantyExpiryDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
    notes: ''
  });

  // Auto-calculate warranty expiry
  useEffect(() => {
    if (formData.purchaseDate && formData.warrantyPeriodMonths) {
      try {
        const date = new Date(formData.purchaseDate);
        const months = parseInt(formData.warrantyPeriodMonths);
        if (!isNaN(date.getTime()) && !isNaN(months)) {
          const expiry = addMonths(date, months);
          setFormData((prev: any) => ({
            ...prev,
            warrantyExpiryDate: format(expiry, 'yyyy-MM-dd')
          }));
        }
      } catch (e) {
        // Ignore invalid dates
      }
    }
  }, [formData.purchaseDate, formData.warrantyPeriodMonths]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const warrantyFileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    if (isScanning) {
      const startCamera = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Camera access denied:", err);
          toast.error("Could not access camera.");
          setIsScanning(false);
        }
      };
      startCamera();
    } else {
      terminateWorker(); // Cleanup when scanner is closed or not used
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isScanning]);

  // Optimized Real-time OCR Loop
  useEffect(() => {
    let active = true;
    let timer: NodeJS.Timeout;

    const scanLoop = async () => {
      if (!isScanning || loading || !active || isAnalyzing) {
        timer = setTimeout(scanLoop, 1000);
        return;
      }

      if (!videoRef.current || !canvasRef.current) {
        timer = setTimeout(scanLoop, 500);
        return;
      }

      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (video.readyState !== video.HAVE_ENOUGH_DATA) {
        timer = setTimeout(scanLoop, 500);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        try {
          // Perform fast local OCR
          const text = await extractRawText(canvas);
          
          // Only trigger Gemini analysis if text is significantly different and has substance
          if (text.trim().length > 30 && text !== lastProcessedText) {
            setIsAnalyzing(true);
            setLastProcessedText(text);
            
            try {
              const data = await analyzeReceiptText(text);
              
              if (scanMode === 'warranty') {
                if (data.warrantyPeriodMonths) {
                  setFormData((prev: any) => ({ ...prev, warrantyPeriodMonths: data.warrantyPeriodMonths.toString() }));
                  toast.success("Warranty period updated!");
                }
              } else {
                if (data.productName && data.productName !== "string" && data.productName.length > 2) {
                  setFormData((prev: any) => ({
                    ...prev,
                    ...data,
                    purchaseDate: data.purchaseDate ? format(new Date(data.purchaseDate), 'yyyy-MM-dd') : prev.purchaseDate,
                    price: data.price ? data.price.toString() : prev.price
                  }));
                  toast.success("Auto-filled from camera", { duration: 1500 });
                }
              }
            } catch (aiErr) {
              console.error("AI structuring failed", aiErr);
            } finally {
              setIsAnalyzing(false);
            }
          }
        } catch (e) {
          console.warn("Scan frame error", e);
        }
      }
      
      if (active) timer = setTimeout(scanLoop, 2500); // Wait 2.5s between frames for efficiency
    };

    if (isScanning) scanLoop();
    
    return () => { 
      active = false; 
      clearTimeout(timer);
    };
  }, [isScanning, loading, lastProcessedText, isAnalyzing]);

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setLoading(true);
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    
    canvas.toBlob(async (blob) => {
      if (blob) {
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
        if (scanMode === 'warranty') {
          await performWarrantyOCR(file);
        } else {
          await performOCR(file);
        }
        setIsScanning(false);
      }
    }, 'image/jpeg');
  };

  const performWarrantyOCR = async (file: File) => {
    setLoading(true);
    try {
      const text = await extractRawText(file);
      const data = await analyzeReceiptText(text);
      if (data.warrantyPeriodMonths) {
        setFormData({ ...formData, warrantyPeriodMonths: data.warrantyPeriodMonths.toString() });
        toast.success("Warranty details extracted!");
      } else {
        toast.info("Could not find specific warranty duration.");
      }
    } catch (e) {
      toast.error("Failed to extract warranty info.");
    } finally {
      setLoading(false);
    }
  };

  const performOCR = async (file: File) => {
    setLoading(true);
    try {
      const data = await processReceiptImage(file);
      setFormData({
        ...formData,
        ...data,
        purchaseDate: data.purchaseDate ? format(new Date(data.purchaseDate), 'yyyy-MM-dd') : formData.purchaseDate,
        price: data.price ? data.price.toString() : formData.price
      });
      toast.success("Receipt data extracted!");
    } catch (e) {
      toast.error("Failed to extract data.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await performOCR(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.productName || !formData.price) {
      toast.error("Please fill required fields.");
      return;
    }

    const purchaseDate = new Date(formData.purchaseDate);
    const warrantyExpiryDate = new Date(formData.warrantyExpiryDate);

    addReceipt({
      ...formData,
      price: parseFloat(formData.price),
      purchaseDate,
      warrantyExpiryDate,
      warrantyPeriodMonths: parseInt(formData.warrantyPeriodMonths)
    });
    
    onClose();
  };

  return (
    <div className="space-y-6 py-4">
      {isScanning ? (
        <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center border-2 border-primary/20">
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />
          
          <div className="absolute inset-0 border-[40px] border-black/20 pointer-events-none">
            <div className="w-full h-full border-2 border-dashed border-white/50 rounded-lg animate-pulse flex items-center justify-center">
              {isAnalyzing ? (
                <div className="bg-primary/90 text-primary-foreground px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium animate-bounce shadow-lg">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                  AI Analyzing...
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                   <span className="text-white/50 text-[10px] uppercase tracking-widest bg-black/40 px-2 py-1 rounded">
                     {scanMode === 'warranty' ? 'Align Warranty Card' : 'Align Receipt Here'}
                   </span>
                   {scanMode === 'warranty' && <ShieldCheck className="text-white/40 w-8 h-8" />}
                </div>
              )}
            </div>
          </div>

          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3 px-4">
            <Button variant="secondary" size="icon" onClick={() => setIsScanning(false)} className="rounded-full h-12 w-12">
              <StopCircle className="h-6 w-6" />
            </Button>
            <Button onClick={handleCapture} disabled={loading} className="rounded-full h-12 px-6 flex-1 flex items-center gap-2">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
              Capture Now
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-muted-foreground/20 rounded-xl p-8 flex flex-col items-center justify-center gap-2 hover:border-primary/40 hover:bg-muted/50 transition-all cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
               {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5 text-primary" />}
            </div>
            <div className="text-center">
               <p className="text-sm font-semibold">Upload Image</p>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileChange} 
            />
          </div>

          <div 
            onClick={() => {
              setScanMode('receipt');
              setIsScanning(true);
            }}
            className="border-2 border-dashed border-muted-foreground/20 rounded-xl p-8 flex flex-col items-center justify-center gap-2 hover:border-primary/40 hover:bg-muted/50 transition-all cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform text-blue-500">
               <Camera className="w-5 h-5" />
            </div>
            <div className="text-center">
               <p className="text-sm font-semibold">Live Camera Scan</p>
            </div>
          </div>
        </div>
      )}

      <div className="relative">
         <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
         <div className="relative flex justify-center text-xs uppercase"><span className="bg-white dark:bg-black px-2 text-muted-foreground">Or Enter Manually</span></div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
           <div className="space-y-2">
              <Label>Product Name*</Label>
              <Input 
                value={formData.productName} 
                onChange={e => setFormData({ ...formData, productName: e.target.value })}
                placeholder="e.g. Sony WH-1000XM5" 
              />
           </div>
           <div className="space-y-2">
              <Label>Merchant*</Label>
              <Input 
                value={formData.merchantName} 
                onChange={e => setFormData({ ...formData, merchantName: e.target.value })}
                placeholder="e.g. Amazon.in" 
              />
           </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
           <div className="space-y-2">
              <Label>Price*</Label>
              <Input 
                type="number" 
                value={formData.price} 
                onChange={e => setFormData({ ...formData, price: e.target.value })}
                placeholder="0.00" 
              />
           </div>
           <div className="space-y-2">
              <Label>Warranty Expiry</Label>
              <Input 
                type="date" 
                value={formData.warrantyExpiryDate} 
                onChange={(e) => setFormData({ ...formData, warrantyExpiryDate: e.target.value })} 
              />
              <p className="text-[10px] text-muted-foreground italic">Calculated from purchase date + period</p>
           </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
           <div className="space-y-2">
              <Label>Category</Label>
              <Select 
                value={formData.category} 
                onValueChange={v => setFormData({ ...formData, category: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent translate="no">
                   {['Electronics', 'Appliances', 'Furniture', 'Clothing', 'Groceries', 'Automotive', 'Others'].map(c => (
                     <SelectItem key={c} value={c}>{c}</SelectItem>
                   ))}
                </SelectContent>
              </Select>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
           <div className="space-y-2">
              <Label>Purchase Date</Label>
              <Input 
                type="date" 
                value={formData.purchaseDate} 
                onChange={e => setFormData({ ...formData, purchaseDate: e.target.value })}
              />
           </div>
           <div className="space-y-2">
              <Label className="flex justify-between items-center">
                <span>Warranty (Months)</span>
                <div className="flex gap-2">
                   <button 
                    type="button"
                    onClick={() => warrantyFileInputRef.current?.click()}
                    className="text-[10px] flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                   >
                     <Upload className="w-3 h-3" /> Upload Card
                   </button>
                   <button 
                    type="button"
                    onClick={() => {
                      setScanMode('warranty');
                      setIsScanning(true);
                    }}
                    className="text-[10px] flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                   >
                     <Camera className="w-3 h-3" /> Scan Card
                   </button>
                </div>
              </Label>
              <Input 
                type="number" 
                value={formData.warrantyPeriodMonths} 
                onChange={e => setFormData({ ...formData, warrantyPeriodMonths: e.target.value })}
              />
              <input 
                type="file" 
                ref={warrantyFileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) performWarrantyOCR(file);
                }} 
              />
           </div>
        </div>

        <div className="space-y-2">
           <Label>Notes</Label>
           <Input 
             value={formData.notes} 
             onChange={e => setFormData({ ...formData, notes: e.target.value })}
             placeholder="Any extra details..." 
           />
        </div>

        <div className="pt-4 flex gap-3">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1">Save Receipt</Button>
        </div>
      </form>
    </div>
  );
};

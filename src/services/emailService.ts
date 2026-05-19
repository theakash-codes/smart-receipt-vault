import emailjs from 'emailjs-com';

// Note: These should ideally be environment variables
// VITE_EMAILJS_SERVICE_ID
// VITE_EMAILJS_TEMPLATE_ID
// VITE_EMAILJS_PUBLIC_KEY

export const sendWarrantyAlert = async (email: string, productName: string, daysLeft: number, expiryDate: string) => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    console.warn("EmailJS not configured. Skipping alert.");
    return;
  }

  const templateParams = {
    to_email: email,
    product_name: productName,
    days_remaining: daysLeft,
    expiry_date: expiryDate,
    message: `Greetings from Smart Receipt Vault! Your warranty for ${productName} is expiring in ${daysLeft} days on ${expiryDate}. Please take necessary actions if you need service.`
  };

  try {
    await emailjs.send(serviceId, templateId, templateParams, publicKey);
    console.log("Email sent successfully");
  } catch (error) {
    console.error("EmailJS Error:", error);
  }
};

export const sendMonthlySummary = async (email: string, totalSpent: string, receiptCount: number) => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID; // Use a different template or the same one with different params
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) return;

  const templateParams = {
    to_email: email,
    subject: "Your Monthly Receipt Summary",
    message: `You have added ${receiptCount} receipts this month with a total spending of ${totalSpent}. Keep tracking with SRV!`
  };

  try {
    await emailjs.send(serviceId, templateId, templateParams, publicKey);
  } catch (error) {
    console.error("EmailJS Error:", error);
  }
};

export const sendReceiptAdditionNotification = async (email: string, userName: string, productName: string, warrantyExpiryDate: string) => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) return;

  const templateParams = {
    to_email: email,
    to_name: userName,
    subject: "New Receipt Added Successfully",
    message: `You have successfully added a new receipt for ${productName}. The warranty for this product is valid until ${warrantyExpiryDate}.`
  };

  try {
    await emailjs.send(serviceId, templateId, templateParams, publicKey);
    console.log("Addition notification email sent successfully");
  } catch (error) {
    console.error("EmailJS Error:", error);
  }
};

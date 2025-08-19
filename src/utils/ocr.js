import { createWorker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';

// Set the PDF.js worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

/**
 * Run OCR on an image file using Tesseract.js
 * @param {File} file - The image file to process
 * @returns {Promise<{text: string}>} - The extracted text
 */
export const ocrImage = async (file) => {
  try {
    // Create a worker for OCR processing
    const worker = await createWorker('eng');
    
    // Convert file to data URL for Tesseract
    const imageUrl = URL.createObjectURL(file);
    
    // Recognize text in the image
    const { data } = await worker.recognize(imageUrl);
    
    // Clean up resources
    URL.revokeObjectURL(imageUrl);
    await worker.terminate();
    
    return { text: data.text };
  } catch (error) {
    console.error('OCR image processing error:', error);
    throw new Error('Failed to process image. Please try again.');
  }
};

/**
 * Run OCR on a PDF file by rendering pages to canvas and processing with Tesseract
 * @param {File} file - The PDF file to process
 * @returns {Promise<{text: string}>} - The extracted text from all pages
 */
export const ocrPdf = async (file) => {
  try {
    // Load the PDF file
    const fileArrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: fileArrayBuffer }).promise;
    
    // Create a worker for OCR processing
    const worker = await createWorker('eng');
    
    let fullText = '';
    
    // Process each page
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      // Get the page
      const page = await pdf.getPage(pageNum);
      
      // Create a canvas to render the page
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      // Set canvas dimensions to match the PDF page
      const viewport = page.getViewport({ scale: 1.5 }); // Scale up for better OCR
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      // Render the PDF page to the canvas
      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;
      
      // Run OCR on the rendered page
      const { data } = await worker.recognize(canvas);
      
      // Append the text from this page
      fullText += data.text + '\n\n';
    }
    
    // Clean up resources
    await worker.terminate();
    
    return { text: fullText.trim() };
  } catch (error) {
    console.error('OCR PDF processing error:', error);
    throw new Error('Failed to process PDF. Please try again.');
  }
};
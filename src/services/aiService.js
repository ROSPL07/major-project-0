/**
 * Service for simplifying medical text using AI techniques
 * Note: In a production app, this would call an actual AI API like OpenAI
 */

/**
 * Simplify medical text to patient-friendly language
 * @param {string} medicalText - The medical text to simplify
 * @returns {Promise<string>} - Simplified text
 */
export const simplifyMedicalText = async (medicalText) => {
  try {
    if (!medicalText || typeof medicalText !== 'string') {
      return 'No information available';
    }
    
    // In a real implementation, this would call an AI API
    // For now, we'll use a more comprehensive rule-based approach
    
    let simplifiedText = medicalText;
    
    // Expanded replacements for common medical terms
    const replacements = {
      // Medication types
      'analgesic': 'pain reliever',
      'antibiotic': 'medicine that fights bacterial infections',
      'anticoagulant': 'blood thinner',
      'antihypertensive': 'blood pressure lowering medicine',
      'anti-inflammatory': 'medicine that reduces swelling and inflammation',
      'bronchodilator': 'medicine that helps you breathe easier',
      'diuretic': 'water pill that removes excess fluid',
      'hypoglycemic': 'medicine that lowers blood sugar',
      'antidepressant': 'medicine that helps with depression',
      'antipsychotic': 'medicine that helps with certain mental health conditions',
      'antihistamine': 'medicine that reduces allergy symptoms',
      'antifungal': 'medicine that treats fungal infections',
      'antiviral': 'medicine that fights virus infections',
      
      // Administration routes
      'oral': 'taken by mouth',
      'topical': 'applied to the skin',
      'subcutaneous': 'injected under the skin',
      'intramuscular': 'injected into a muscle',
      'intravenous': 'given through a vein',
      'sublingual': 'placed under the tongue',
      'transdermal': 'absorbed through the skin',
      'ophthalmic': 'applied to the eyes',
      'otic': 'applied to the ears',
      'nasal': 'applied in the nose',
      'rectal': 'inserted into the rectum',
      'vaginal': 'inserted into the vagina',
      
      // Medical terms
      'contraindicated': 'should not be used',
      'adverse effects': 'side effects',
      'adverse reactions': 'side effects',
      'hypertension': 'high blood pressure',
      'hypotension': 'low blood pressure',
      'myocardial infarction': 'heart attack',
      'cerebrovascular accident': 'stroke',
      'gastrointestinal': 'related to the stomach and intestines',
      'hepatic': 'related to the liver',
      'renal': 'related to the kidneys',
      'pulmonary': 'related to the lungs',
      'cardiac': 'related to the heart',
      'neurological': 'related to the brain and nerves',
      'edema': 'swelling due to fluid buildup',
      'dyspnea': 'difficulty breathing',
      'pruritus': 'itching',
      'vertigo': 'dizziness',
      'nausea': 'feeling sick to your stomach',
      'pyrexia': 'fever',
      'somnolence': 'sleepiness',
      'insomnia': 'trouble sleeping',
      'anorexia': 'loss of appetite',
      'dyspepsia': 'indigestion',
      'constipation': 'trouble having bowel movements',
      'diarrhea': 'loose, watery stools',
      'hyperglycemia': 'high blood sugar',
      'hypoglycemia': 'low blood sugar',
      'tachycardia': 'fast heart rate',
      'bradycardia': 'slow heart rate',
      'hyponatremia': 'low sodium in the blood',
      'hyperkalemia': 'high potassium in the blood',
      'hypercholesterolemia': 'high cholesterol',
    };
    
    // Apply replacements
    Object.entries(replacements).forEach(([medical, simple]) => {
      const regex = new RegExp(`\\b${medical}\\b`, 'gi');
      simplifiedText = simplifiedText.replace(regex, simple);
    });
    
    // Break long paragraphs into shorter sentences
    simplifiedText = simplifiedText
      .replace(/\. /g, '.\n')
      .split('\n')
      .map(sentence => {
        // Shorten very long sentences
        if (sentence.length > 120) {
          // Try to find a natural break point
          const breakPoint = sentence.lastIndexOf(',', 120);
          if (breakPoint > 60) {
            return sentence.substring(0, breakPoint + 1) + '\n' + sentence.substring(breakPoint + 1);
          }
          return sentence;
        }
        return sentence;
      })
      .join('\n');
    
    // Convert to bullet points for better readability when appropriate
    if (simplifiedText.length > 200 && !simplifiedText.includes('•')) {
      simplifiedText = simplifiedText
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => `• ${line}`)
        .join('\n');
    }
    
    return simplifiedText;
  } catch (error) {
    console.error('Error simplifying text:', error);
    return medicalText || 'No information available'; // Return original text if simplification fails
  }
};

/**
 * Generate a simplified explanation for a medicine
 * @param {Object} medicineData - The medicine data from the API
 * @returns {Promise<Object>} - Object with simplified explanations
 */
export const generateSimplifiedExplanation = async (medicineData) => {
  if (!medicineData) return null;
  
  try {
    const simplifiedData = {
      ...medicineData,
      simplifiedPurpose: await simplifyMedicalText(medicineData.purpose),
      simplifiedSideEffects: await simplifyMedicalText(medicineData.sideEffects),
      simplifiedPrecautions: await simplifyMedicalText(medicineData.precautions),
      simplifiedDosage: await simplifyMedicalText(medicineData.dosage),
      simplifiedWhenToUse: await simplifyMedicalText(medicineData.whenToUse),
      simplifiedHowToUse: await simplifyMedicalText(medicineData.howToUse),
      simplifiedWhenNotToUse: await simplifyMedicalText(medicineData.whenNotToUse),
    };
    
    return simplifiedData;
  } catch (error) {
    console.error('Error generating simplified explanation:', error);
    return medicineData; // Return original data if simplification fails
  }
};
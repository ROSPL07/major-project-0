/**
 * Service for fetching medicine information from RxNorm and openFDA APIs
 */
import Fuse from 'fuse.js';
import formatMedicineInfo from '../utils/medicineFormatter';

// API base URLs
const OPENFDA_API_BASE = 'https://api.fda.gov/drug';
const RXNORM_API_BASE = 'https://rxnav.nlm.nih.gov/REST/rxcui';

// Cache for medicine data to avoid repeated API calls
const medicineCache = new Map();

// Cache for fuzzy search instances
let fuseInstance = null;
let knownMedicines = [];

/**
 * Initialize fuzzy search with known medicines
 * @param {Array} medicines - List of known medicine names
 */
const initFuzzySearch = (medicines) => {
  knownMedicines = medicines;
  const options = {
    includeScore: true,
    threshold: 0.4,
    keys: ['name']
  };
  fuseInstance = new Fuse(medicines.map(name => ({ name })), options);
};

/**
 * Find closest medicine name using fuzzy matching
 * @param {string} medicineName - The potentially misspelled medicine name
 * @returns {string} - The closest matching medicine name or the original if no match
 */
const findClosestMedicineName = (medicineName) => {
  if (!fuseInstance || knownMedicines.length === 0) {
    return medicineName; // Return original if fuzzy search not initialized
  }
  
  const results = fuseInstance.search(medicineName);
  if (results.length > 0 && results[0].score < 0.4) {
    return results[0].item.name;
  }
  
  return medicineName; // Return original if no good match found
};

/**
 * Search for medicine information by name with fuzzy matching
 * @param {string} medicineName - The name of the medicine to search for
 * @returns {Promise<Object>} - Medicine information
 */
/**
 * Validate medicine name using RxNorm API
 * @param {string} medicineName - The name of the medicine to validate
 * @returns {Promise<boolean>} - True if valid, false otherwise
 */
export const validateMedicineName = async (medicineName) => {
  try {
    if (!medicineName || medicineName.trim() === '') {
      return false;
    }
    
    // Encode the medicine name for URL
    const encodedName = encodeURIComponent(medicineName.trim());
    
    // Construct the API URL for RxNorm validation
    const url = `${RXNORM_API_BASE}.json?name=${encodedName}&search=1`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`RxNorm API error: ${response.status}`);
      return false;
    }
    
    const data = await response.json();
    
    // Check if the API returned any results
    return data.idGroup && data.idGroup.rxnormId && data.idGroup.rxnormId.length > 0;
  } catch (error) {
    console.error('Error validating medicine name:', error);
    return false;
  }
};

/**
 * Search for medicine information by name with validation and formatting
 * @param {string} medicineName - The name of the medicine to search for
 * @returns {Promise<Object>} - Medicine information
 */
export const searchMedicineByName = async (medicineName) => {
  try {
    if (!medicineName || medicineName.trim() === '') {
      return "❌ Invalid medicine name. Please try again.";
    }
    
    // Check cache first
    const cacheKey = medicineName.toLowerCase().trim();
    if (medicineCache.has(cacheKey)) {
      console.log('Returning cached medicine data for:', medicineName);
      return medicineCache.get(cacheKey);
    }
    
    // First validate the medicine name using RxNorm API
    const isValid = await validateMedicineName(medicineName);
    if (!isValid) {
      console.log(`Invalid medicine name: ${medicineName}`);
      return "No information available.";
    }
    
    // Try to find closest match using fuzzy search
    const closestName = findClosestMedicineName(medicineName);
    console.log(`Searching for medicine: ${medicineName} (closest match: ${closestName})`);
    
    // Encode the medicine name for URL
    const encodedName = encodeURIComponent(closestName);
    
    // Construct the API URL for drug label information
    const url = `${OPENFDA_API_BASE}/label.json?search=openfda.generic_name:"${encodedName}"+openfda.brand_name:"${encodedName}"&limit=1`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      // Try a more general search if specific search fails
      return searchMedicineGeneral(closestName);
    }
    
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const rawData = formatMedicineData(data.results[0]);
      const formattedInfo = formatMedicineInfo(rawData);
      
      // Validate that we have meaningful information
      if (!formattedInfo || Object.values(formattedInfo).every(val => val.includes('No') && val.includes('available'))) {
        return "No information available.";
      }
      
      // Update cache with formatted data
      medicineCache.set(cacheKey, formattedInfo);
      
      return formattedInfo;
    } else {
      // Try a more general search if no results
      return searchMedicineGeneral(closestName);
    }
  } catch (error) {
    console.error('Error fetching medicine data:', error);
    return "❌ Invalid medicine name. Please try again.";
  }
};

/**
 * Perform a more general search for medicine
 * @param {string} medicineName - The name of the medicine to search for
 * @returns {Promise<Object>} - Medicine information
 */
const searchMedicineGeneral = async (medicineName) => {
  try {
    const encodedName = encodeURIComponent(medicineName);
    // More general search in all text fields
    const url = `${OPENFDA_API_BASE}/label.json?search=${encodedName}&limit=1`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      if (response.status === 404) {
        return "No information available.";
      } else if (response.status === 429) {
        return 'No information available.';
      } else {
        return 'No information available.';
      }
    }
    
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const rawData = formatMedicineData(data.results[0]);
      const formattedInfo = formatMedicineInfo(rawData);
      
      // Update cache with formatted data
      const cacheKey = medicineName.toLowerCase().trim();
      medicineCache.set(cacheKey, formattedInfo);
      
      return formattedInfo;
    } else {
      return "No information available.";
    }
  } catch (error) {
    console.error('Error in general medicine search:', error);
    return "No information available.";
  }
};

/**
 * Format the raw API data into a more usable structure
 * @param {Object} rawData - Raw data from the API
 * @returns {Object} - Formatted medicine data
 */
const formatMedicineData = (rawData) => {
  const openfda = rawData.openfda || {};
  
  // Extract the most important information
  return {
    name: openfda.generic_name?.[0] || openfda.brand_name?.[0] || 'Unknown',
    description: rawData.description?.[0] || rawData.indications_and_usage?.[0] || 'No description available',
    purpose: rawData.purpose?.[0] || rawData.indications_and_usage?.[0] || 'No purpose information available',
    sideEffects: rawData.adverse_reactions?.[0] || rawData.warnings?.[0] || 'No side effects information available',
    precautions: rawData.precautions?.[0] || rawData.warnings?.[0] || 'No precautions information available',
    dosage: rawData.dosage_and_administration?.[0] || 'No dosage information available',
    interactions: rawData.drug_interactions?.[0] || 'No interaction information available',
    warnings: rawData.boxed_warning?.[0] || rawData.warnings?.[0] || 'No warnings available',
    whenToUse: rawData.indications_and_usage?.[0] || 'No usage information available',
    howToUse: rawData.dosage_and_administration?.[0] || 'No administration information available',
    whenNotToUse: rawData.contraindications?.[0] || 'No contraindication information available',
  };
};

/**
 * Initialize the API with a list of known medicines
 * @param {Array} medicines - List of medicine names
 */
export const initMedicineApi = (medicines = []) => {
  if (Array.isArray(medicines) && medicines.length > 0) {
    initFuzzySearch(medicines);
  }
};

// Initialize with some common medicines to help with fuzzy matching
initMedicineApi([
  'Acetaminophen', 'Ibuprofen', 'Aspirin', 'Lisinopril', 'Atorvastatin', 
  'Levothyroxine', 'Metformin', 'Amlodipine', 'Metoprolol', 'Omeprazole',
  'Losartan', 'Albuterol', 'Gabapentin', 'Hydrochlorothiazide', 'Sertraline',
  'Simvastatin', 'Montelukast', 'Pantoprazole', 'Furosemide', 'Fluticasone'
]);
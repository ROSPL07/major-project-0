import { useState, useEffect } from 'react';
import { searchMedicineByName } from '../services/medicineApi';
import { generateSimplifiedExplanation } from '../services/aiService';

// Icons for medicine details sections
const Icons = {
  name: '💊',
  purpose: '📌',
  howToUse: '💧',
  dosage: '⚖️',
  sideEffects: '⚠️',
  whenNotToUse: '🚫',
  precautions: '🔒'
};

function MedicineCard({ medicine, onUpdate, onAcceptToggle, onFetchInfo = null, details = null, isAccepted: initialIsAccepted }) {
  const [isAccepted, setIsAccepted] = useState(true);
  const [name, setName] = useState(medicine.name);
  const [dose, setDose] = useState(medicine.dose);
  const [timesText, setTimesText] = useState(medicine.times.join(', '));
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Initialize from props
  useEffect(() => {
    setIsAccepted(initialIsAccepted !== undefined ? initialIsAccepted : (medicine.isAccepted !== undefined ? medicine.isAccepted : true));
    setName(medicine.name || '');
    setDose(medicine.dose || '');
    setTimesText(medicine.times?.join(', ') || '');
  }, [medicine, initialIsAccepted]);
  
  const handleAcceptToggle = () => {
    const newAcceptedState = !isAccepted;
    setIsAccepted(newAcceptedState);
    if (onAcceptToggle) {
      onAcceptToggle(medicine.id, newAcceptedState);
    }
  };
  
  const handleUpdate = () => {
    const updatedMedicine = {
      ...medicine,
      name,
      dose,
      times: timesText.split(',').map(time => time.trim()).filter(time => time !== '')
    };
    onUpdate(updatedMedicine);
  };
  
  const handleFetchInfo = async () => {
    // Validate medicine name before fetching
    if (!name.trim()) {
      setError('Please enter a valid medicine name');
      return;
    }
    
    try {
      setIsFetching(true);
      setError(null);
      
      // If details are already provided, use them
      if (details) {
        // Expand the card to show details
        setIsExpanded(true);
        return;
      }
      
      // Fetch medicine information from API
      const medicineInfo = await searchMedicineByName(name);
      
      // Check if the result is an error message
      if (typeof medicineInfo === 'string' && medicineInfo.startsWith('❌')) {
        setError(medicineInfo);
        return;
      }
      
      // Call the onFetchInfo callback with the information
      if (onFetchInfo) {
        onFetchInfo(medicine.id, medicineInfo);
      }
      
      // Auto-expand details when info is fetched
      setIsExpanded(true);
    } catch (err) {
      console.error('Error fetching medicine info:', err);
      setError(err.message || 'Failed to fetch medicine information. Please try again.');
    } finally {
      setIsFetching(false);
    }
  };
  
  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };
  
  return (
    <div className={`medicine-card ${isAccepted ? 'accepted' : 'rejected'}`}>
      <div className="medicine-card-header">
        <div className="medicine-summary">
          <div className="medicine-basic-info">
            <div className="field">
              <label htmlFor={`name-${medicine.id}`}>Name:</label>
              <input
                id={`name-${medicine.id}`}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={handleUpdate}
                className="input"
              />
            </div>
            
            <div className="field">
              <label htmlFor={`dose-${medicine.id}`}>Dose:</label>
              <input
                id={`dose-${medicine.id}`}
                type="text"
                value={dose}
                onChange={(e) => setDose(e.target.value)}
                onBlur={handleUpdate}
                className="input"
              />
            </div>
            
            <div className="field">
            <label htmlFor={`times-${medicine.id}`}>Times:</label>
            <input
              id={`times-${medicine.id}`}
              type="text"
              value={timesText}
              onChange={(e) => setTimesText(e.target.value)}
              onBlur={handleUpdate}
              placeholder="e.g., morning, 2pm, night"
              className="input"
            />
          </div>
        </div>
        
        </div>
        <div className="card-actions">
          {onFetchInfo && (
            <button 
              className="button fetch-button"
              onClick={handleFetchInfo}
              disabled={isFetching}
              aria-label="Fetch medicine information"
            >
              {isFetching ? 'Fetching...' : 'Fetch Info'}
            </button>
          )}
          
          {(medicine.details || details) && (
            <button 
              className={`button toggle-details-button ${isExpanded ? 'expanded' : ''}`}
              onClick={toggleExpand}
              aria-expanded={isExpanded}
              aria-label={isExpanded ? 'Hide details' : 'Show details'}
            >
              {isExpanded ? 'Hide Details' : 'Show Details'}
            </button>
          )}
          
          {onAcceptToggle && (
            <button 
              className={`toggle-button ${isAccepted ? 'accepted' : 'rejected'}`}
              onClick={handleAcceptToggle}
              aria-pressed={isAccepted}
              aria-label={isAccepted ? 'Medicine accepted' : 'Medicine rejected'}
            >
              {isAccepted ? 'Accepted' : 'Rejected'}
            </button>
          )}
        </div>
      </div>
      
      {error && <div className="error-message">{error}</div>}
      
      {/* Medicine details section (shown conditionally) */}
      {isExpanded && (medicine.details || details) && (
        <div className="medicine-details">
          {typeof (medicine.details || details) === 'string' ? (
            // Display pre-formatted string from API
            <div className="detail-content">
              <p className="info-message">Basic information only. Please consult your doctor for complete details.</p>
              <div dangerouslySetInnerHTML={{ __html: (medicine.details || details).replace(/\n/g, '<br>') }} />
            </div>
          ) : (
            // Display structured data with icons
            <>
              <p className="info-message">Basic information only. Please consult your doctor for complete details.</p>
              
              <div className="detail-section">
                <h3>{Icons.name} {name}</h3>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.purpose} Why it's Prescribed</h3>
                <p>{(medicine.details || details)?.simplifiedPurpose || (medicine.details || details)?.purpose || 'No information available.'}</p>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.howToUse} How to Take</h3>
                <p>{(medicine.details || details)?.simplifiedHowToUse || (medicine.details || details)?.howToUse || 'Follow your doctor\'s instructions.'}</p>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.dosage} Dosage</h3>
                <p>{dose || 'As prescribed by your doctor.'}</p>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.sideEffects} Side Effects</h3>
                <p>{(medicine.details || details)?.simplifiedSideEffects || (medicine.details || details)?.sideEffects || 'No information available.'}</p>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.precautions} Precautions</h3>
                <p>{(medicine.details || details)?.simplifiedPrecautions || (medicine.details || details)?.precautions || 'Consult your doctor for precautions.'}</p>
              </div>
              
              <div className="detail-section">
                <h3>{Icons.whenNotToUse} When Not to Use</h3>
                <p>{(medicine.details || details)?.simplifiedWhenNotToUse || (medicine.details || details)?.whenNotToUse || 'Consult your doctor for contraindications.'}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default MedicineCard;
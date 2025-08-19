import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';

// Create context
const AppContext = createContext();

// Default state
const defaultState = {
  elderlyMode: false,
  medicines: [] // each: { id: string, name: string, dose: string, times: string[], details: Object }
};

// Storage key
const STORAGE_KEY = 'curalens_state_v1';

// Custom hook to use the app context
function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}

// App Provider component for global state management
function AppProvider({ children }) {
  const [state, setState] = useState(defaultState);
  const { get, set } = useLocalStorage();
  
  // Load state from localStorage on mount
  useEffect(() => {
    const savedState = get(STORAGE_KEY, defaultState);
    setState(savedState);
  }, []);
  
  // Save state to localStorage when it changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      set(STORAGE_KEY, state);
    }, 300);
    
    return () => clearTimeout(timer);
  }, [state, set]);
  
  // Action: Toggle elderly mode
  const toggleElderlyMode = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      elderlyMode: !prevState.elderlyMode
    }));
  }, []);
  
  // Action: Add medicine with enhanced details
  const addMedicine = useCallback(({ name, dose, timesText, details = null }) => {
    if (!name.trim()) return; // Don't add empty medicines
    
    // Parse times from comma-separated text
    const times = timesText
      .split(',')
      .map(time => time.trim())
      .filter(time => time !== '');
    
    const newMedicine = {
      id: Date.now().toString(), // Simple unique ID
      name: name.trim(),
      dose: dose.trim(),
      times,
      details // New field for medicine details
    };
    
    setState(prevState => ({
      ...prevState,
      medicines: [...prevState.medicines, newMedicine]
    }));
  }, []);
  
  // Action: Update medicine details
  const updateMedicineDetails = useCallback((id, details) => {
    setState(prevState => ({
      ...prevState,
      medicines: prevState.medicines.map(medicine => 
        medicine.id === id ? { ...medicine, details } : medicine
      )
    }));
  }, []);
  
  // Action: Remove medicine
  const removeMedicine = useCallback((id) => {
    setState(prevState => ({
      ...prevState,
      medicines: prevState.medicines.filter(medicine => medicine.id !== id)
    }));
  }, []);
  
  // Context value
  const value = {
    ...state,
    toggleElderlyMode,
    addMedicine,
    updateMedicineDetails,
    removeMedicine
  };
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// Export as default object with named properties
const AppContextExports = {
  AppProvider,
  useAppContext
};

export default AppContextExports;
export { AppProvider, useAppContext };
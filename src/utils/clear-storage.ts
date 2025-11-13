// Utility to clear corrupted user data from storage
export async function clearUserStorage() {
  try {
    if (typeof window !== 'undefined' && window.spark?.kv) {
      await window.spark.kv.delete('current-user');
      console.log('Cleared user data from storage');
    }
  } catch (error) {
    console.error('Error clearing user data:', error);
  }
}

// Auto-clear on import if we detect issues
if (typeof window !== 'undefined') {
  // Only clear if we can detect this is a fresh load with issues
  const shouldClear = window.location.search.includes('clear-storage') || 
                     localStorage.getItem('force-clear-user-data') === 'true';
  
  if (shouldClear) {
    clearUserStorage();
    localStorage.removeItem('force-clear-user-data');
  }
}
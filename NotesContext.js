import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './AuthContext';

const NotesContext = createContext();

export const useNotes = () => {
  const context = useContext(NotesContext);
  if (!context) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return context;
};

export const NotesProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [notes, setNotes] = useState([]);
  const [offlineChanges, setOfflineChanges] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Offline storage keys
  const OFFLINE_NOTES_KEY = 'offline_notes';
  const OFFLINE_CHANGES_KEY = 'offline_changes';

  // Load offline data on mount
  useEffect(() => {
    loadOfflineData();
  }, []);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync offline changes when back online
  useEffect(() => {
    if (isOnline && offlineChanges.length > 0) {
      syncOfflineChanges();
    }
  }, [isOnline, offlineChanges]);

  const loadOfflineData = () => {
    try {
      const storedNotes = localStorage.getItem(OFFLINE_NOTES_KEY);
      const storedChanges = localStorage.getItem(OFFLINE_CHANGES_KEY);
      
      if (storedNotes) {
        setNotes(JSON.parse(storedNotes));
      }
      if (storedChanges) {
        setOfflineChanges(JSON.parse(storedChanges));
      }
    } catch (error) {
      console.error('Error loading offline data:', error);
    }
  };

  const saveOfflineData = (notesData, changesData) => {
    try {
      localStorage.setItem(OFFLINE_NOTES_KEY, JSON.stringify(notesData));
      localStorage.setItem(OFFLINE_CHANGES_KEY, JSON.stringify(changesData));
    } catch (error) {
      console.error('Error saving offline data:', error);
    }
  };

  const addOfflineChange = (change) => {
    const newChange = {
      ...change,
      id: Date.now().toString(),
      timestamp: new Date().toISOString()
    };
    const updatedChanges = [...offlineChanges, newChange];
    setOfflineChanges(updatedChanges);
    saveOfflineData(notes, updatedChanges);
  };

  const syncOfflineChanges = async () => {
    if (!currentUser) return;

    try {
      const batch = writeBatch(db);
      const changesToProcess = [...offlineChanges];

      for (const change of changesToProcess) {
        try {
          switch (change.type) {
            case 'create':
              const docRef = await addDoc(collection(db, 'notes'), {
                ...change.data,
                ownerUid: currentUser.uid,
                createdAt: serverTimestamp(),
                lastUpdated: serverTimestamp(),
                history: [{
                  timestamp: new Date().toISOString(),
                  uid: currentUser.uid,
                  changesSummary: 'Note created'
                }]
              });
              
              // Update local note with Firestore ID
              setNotes(prev => prev.map(note => 
                note.tempId === change.data.tempId 
                  ? { ...note, id: docRef.id, tempId: undefined }
                  : note
              ));
              break;

            case 'update':
              const noteRef = doc(db, 'notes', change.noteId);
              await updateDoc(noteRef, {
                ...change.data,
                lastUpdated: serverTimestamp(),
                history: change.history
              });
              break;

            case 'delete':
              await deleteDoc(doc(db, 'notes', change.noteId));
              break;
          }
        } catch (error) {
          console.error('Error syncing change:', error);
        }
      }

      // Clear synced changes
      setOfflineChanges([]);
      saveOfflineData(notes, []);
      
      // Refresh notes from Firestore
      fetchNotes();
    } catch (error) {
      console.error('Error syncing offline changes:', error);
    }
  };

  const fetchNotes = async () => {
    if (!currentUser) return;

    try {
      const notesQuery = query(
        collection(db, 'notes'),
        where('ownerUid', '==', currentUser.uid),
        orderBy('lastUpdated', 'desc')
      );

      const sharedQuery = query(
        collection(db, 'notes'),
        where('sharedWith', 'array-contains', currentUser.uid),
        orderBy('lastUpdated', 'desc')
      );

      const unsubscribeOwner = onSnapshot(notesQuery, (snapshot) => {
        const ownerNotes = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        const unsubscribeShared = onSnapshot(sharedQuery, (sharedSnapshot) => {
          const sharedNotes = sharedSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));

          const allNotes = [...ownerNotes, ...sharedNotes];
          setNotes(allNotes);
          saveOfflineData(allNotes, offlineChanges);
        });

        return unsubscribeShared;
      });

      return unsubscribeOwner;
    } catch (error) {
      console.error('Error fetching notes:', error);
    }
  };

  const createNote = async (title, content, tags = []) => {
    if (!currentUser) return;

    const newNote = {
      title,
      content,
      tags,
      ownerUid: currentUser.uid,
      sharedWith: [],
      lastUpdated: new Date().toISOString(),
      history: [{
        timestamp: new Date().toISOString(),
        uid: currentUser.uid,
        changesSummary: 'Note created'
      }],
      tempId: Date.now().toString() // Temporary ID for offline tracking
    };

    if (isOnline) {
      try {
        const docRef = await addDoc(collection(db, 'notes'), {
          ...newNote,
          createdAt: serverTimestamp(),
          lastUpdated: serverTimestamp()
        });
        
        const noteWithId = { ...newNote, id: docRef.id, tempId: undefined };
        setNotes(prev => [noteWithId, ...prev]);
        saveOfflineData([noteWithId, ...notes], offlineChanges);
        
        // Add to activity
        await addDoc(collection(db, 'activity'), {
          noteId: docRef.id,
          action: 'created',
          actorUid: currentUser.uid,
          timestamp: serverTimestamp()
        });
      } catch (error) {
        console.error('Error creating note:', error);
        throw error;
      }
    } else {
      // Store offline
      setNotes(prev => [newNote, ...prev]);
      saveOfflineData([newNote, ...notes], offlineChanges);
      addOfflineChange({
        type: 'create',
        data: newNote
      });
    }
  };

  const updateNote = async (noteId, updates) => {
    if (!currentUser) return;

    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    const updatedNote = {
      ...note,
      ...updates,
      lastUpdated: new Date().toISOString()
    };

    // Add to history
    const historyEntry = {
      timestamp: new Date().toISOString(),
      uid: currentUser.uid,
      changesSummary: `Updated: ${Object.keys(updates).join(', ')}`
    };

    updatedNote.history = [
      historyEntry,
      ...(note.history || []).slice(0, 19) // Keep only last 20 versions
    ];

    if (isOnline) {
      try {
        await updateDoc(doc(db, 'notes', noteId), {
          ...updates,
          lastUpdated: serverTimestamp(),
          history: updatedNote.history
        });

        setNotes(prev => prev.map(n => n.id === noteId ? updatedNote : n));
        saveOfflineData(notes.map(n => n.id === noteId ? updatedNote : n), offlineChanges);

        // Add to activity
        await addDoc(collection(db, 'activity'), {
          noteId,
          action: 'edited',
          actorUid: currentUser.uid,
          timestamp: serverTimestamp()
        });
      } catch (error) {
        console.error('Error updating note:', error);
        throw error;
      }
    } else {
      // Store offline
      setNotes(prev => prev.map(n => n.id === noteId ? updatedNote : n));
      saveOfflineData(notes.map(n => n.id === noteId ? updatedNote : n), offlineChanges);
      addOfflineChange({
        type: 'update',
        noteId,
        data: updates,
        history: updatedNote.history
      });
    }
  };

  const deleteNote = async (noteId) => {
    if (!currentUser) return;

    if (isOnline) {
      try {
        await deleteDoc(doc(db, 'notes', noteId));
        setNotes(prev => prev.filter(n => n.id !== noteId));
        saveOfflineData(notes.filter(n => n.id !== noteId), offlineChanges);

        // Add to activity
        await addDoc(collection(db, 'activity'), {
          noteId,
          action: 'deleted',
          actorUid: currentUser.uid,
          timestamp: serverTimestamp()
        });
      } catch (error) {
        console.error('Error deleting note:', error);
        throw error;
      }
    } else {
      // Store offline
      setNotes(prev => prev.filter(n => n.id !== noteId));
      saveOfflineData(notes.filter(n => n.id !== noteId), offlineChanges);
      addOfflineChange({
        type: 'delete',
        noteId
      });
    }
  };

  const shareNote = async (noteId, userUids) => {
    if (!currentUser) return;

    try {
      await updateDoc(doc(db, 'notes', noteId), {
        sharedWith: userUids,
        lastUpdated: serverTimestamp()
      });

      setNotes(prev => prev.map(n => 
        n.id === noteId 
          ? { ...n, sharedWith: userUids, lastUpdated: new Date().toISOString() }
          : n
      ));

      // Add to activity
      await addDoc(collection(db, 'activity'), {
        noteId,
        action: 'shared',
        actorUid: currentUser.uid,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      console.error('Error sharing note:', error);
      throw error;
    }
  };

  const value = {
    notes,
    offlineChanges,
    isOnline,
    createNote,
    updateNote,
    deleteNote,
    shareNote,
    fetchNotes,
    syncOfflineChanges
  };

  return (
    <NotesContext.Provider value={value}>
      {children}
    </NotesContext.Provider>
  );
};

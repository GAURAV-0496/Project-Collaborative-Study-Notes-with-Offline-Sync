import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { useAuth } from '../contexts/AuthContext';
import { useNotes } from '../contexts/NotesContext';
import { formatDistanceToNow } from 'date-fns';
import './NoteEditor.css';

const NoteEditor = () => {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { notes, updateNote, deleteNote } = useNotes();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const note = notes.find(n => n.id === noteId);
  const isOwner = note?.ownerUid === currentUser?.uid;
  const canEdit = isOwner || note?.sharedWith?.includes(currentUser?.uid);

  useEffect(() => {
    if (note) {
      setTitle(note.title || '');
      setContent(note.content || '');
      setTags(note.tags?.join(', ') || '');
      setHasUnsavedChanges(false);
    }
  }, [note]);

  useEffect(() => {
    if (!note) return;

    const hasChanges = 
      title !== note.title ||
      content !== note.content ||
      tags !== (note.tags?.join(', ') || '');

    setHasUnsavedChanges(hasChanges);
  }, [title, content, tags, note]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleSave = async () => {
    if (!note || !hasUnsavedChanges) return;

    setIsSaving(true);
    try {
      const tagArray = tags.split(',').map(tag => tag.trim()).filter(Boolean);
      await updateNote(note.id, {
        title: title.trim(),
        content,
        tags: tagArray
      });
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Error saving note:', error);
      alert('Failed to save note. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!note || !isOwner) return;

    if (window.confirm('Are you sure you want to delete this note? This action cannot be undone.')) {
      setIsDeleting(true);
      try {
        await deleteNote(note.id);
        navigate('/dashboard');
      } catch (error) {
        console.error('Error deleting note:', error);
        alert('Failed to delete note. Please try again.');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleDiscard = () => {
    if (hasUnsavedChanges) {
      if (window.confirm('Are you sure you want to discard your changes?')) {
        setTitle(note.title || '');
        setContent(note.content || '');
        setTags(note.tags?.join(', ') || '');
        setHasUnsavedChanges(false);
      }
    }
  };

  const quillModules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'code-block'],
      ['clean']
    ],
  };

  const quillFormats = [
    'header',
    'bold', 'italic', 'underline',
    'list', 'bullet',
    'link', 'code-block'
  ];

  if (!note) {
    return (
      <div className="note-editor">
        <div className="loading">Loading note...</div>
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="note-editor">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to edit this note.</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="note-editor">
      <div className="editor-header">
        <div className="header-left">
          <button 
            onClick={() => navigate('/dashboard')}
            className="btn-back"
          >
            ← Back to Dashboard
          </button>
          <h1>Edit Note</h1>
        </div>
        
        <div className="header-right">
          {hasUnsavedChanges && (
            <span className="unsaved-indicator">
              Unsaved changes
            </span>
          )}
          
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="btn-history"
          >
            📜 History
          </button>
          
          <button 
            onClick={handleDiscard}
            className="btn-secondary"
            disabled={!hasUnsavedChanges}
          >
            Discard
          </button>
          
          <button 
            onClick={handleSave}
            className="btn-primary"
            disabled={!hasUnsavedChanges || isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
          
          {isOwner && (
            <button 
              onClick={handleDelete}
              className="btn-delete"
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          )}
        </div>
      </div>

      <div className="editor-content">
        <div className="form-group">
          <label htmlFor="title">Title</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter note title"
            className="title-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="tags">Tags</label>
          <input
            type="text"
            id="tags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Enter tags separated by commas"
            className="tags-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="content">Content</label>
          <div className="editor-container">
            <ReactQuill
              value={content}
              onChange={setContent}
              modules={quillModules}
              formats={quillFormats}
              placeholder="Start writing your note..."
              theme="snow"
            />
          </div>
        </div>
      </div>

      {/* History Panel */}
      {showHistory && (
        <div className="history-panel">
          <div className="history-header">
            <h3>Note History</h3>
            <button 
              onClick={() => setShowHistory(false)}
              className="btn-close"
            >
              ×
            </button>
          </div>
          
          <div className="history-list">
            {note.history && note.history.length > 0 ? (
              note.history.map((entry, index) => (
                <div key={index} className="history-item">
                  <div className="history-meta">
                    <span className="history-action">{entry.changesSummary}</span>
                    <span className="history-time">
                      {formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="history-user">
                    User ID: {entry.uid}
                  </div>
                </div>
              ))
            ) : (
              <p>No history available</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NoteEditor;

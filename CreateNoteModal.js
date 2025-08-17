import React, { useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { useNotes } from '../contexts/NotesContext';
import './CreateNoteModal.css';

const CreateNoteModal = ({ onClose }) => {
  const { createNote } = useNotes();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim()) {
      alert('Please enter a title for your note');
      return;
    }

    setLoading(true);
    try {
      const tagArray = tags.split(',').map(tag => tag.trim()).filter(Boolean);
      await createNote(title.trim(), content, tagArray);
      onClose();
    } catch (error) {
      console.error('Error creating note:', error);
      alert('Failed to create note. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (title.trim() || content.trim() || tags.trim()) {
      if (window.confirm('Are you sure you want to discard this note?')) {
        onClose();
      }
    } else {
      onClose();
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

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content create-note-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Note</h2>
          <button onClick={handleCancel} className="btn-close">×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter note title"
              required
              className="title-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="tags">Tags (optional)</label>
            <input
              type="text"
              id="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Enter tags separated by commas (e.g., study, math, exam)"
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

          <div className="modal-actions">
            <button 
              type="button" 
              onClick={handleCancel}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={loading || !title.trim()}
            >
              {loading ? 'Creating...' : 'Create Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateNoteModal;

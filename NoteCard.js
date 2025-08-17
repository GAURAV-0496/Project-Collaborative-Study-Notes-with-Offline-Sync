import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotes } from '../contexts/NotesContext';
import { formatDistanceToNow } from 'date-fns';
import './NoteCard.css';

const NoteCard = ({ note }) => {
  const { currentUser } = useAuth();
  const { deleteNote, shareNote } = useNotes();
  const navigate = useNavigate();
  
  const [showActions, setShowActions] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmails, setShareEmails] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = note.ownerUid === currentUser?.uid;
  const isShared = note.sharedWith?.includes(currentUser?.uid);
  const hasOfflineChanges = note.tempId; // Temporary ID indicates offline changes

  const handleEdit = () => {
    navigate(`/note/${note.id}`);
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this note? This action cannot be undone.')) {
      setIsDeleting(true);
      try {
        await deleteNote(note.id);
      } catch (error) {
        console.error('Error deleting note:', error);
        alert('Failed to delete note. Please try again.');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleShare = async () => {
    if (!shareEmails.trim()) return;
    
    const emails = shareEmails.split(',').map(email => email.trim()).filter(Boolean);
    try {
      await shareNote(note.id, emails);
      setShowShareModal(false);
      setShareEmails('');
    } catch (error) {
      console.error('Error sharing note:', error);
      alert('Failed to share note. Please try again.');
    }
  };

  const getStatusColor = () => {
    if (hasOfflineChanges) return 'offline';
    if (isOwner) return 'owned';
    if (isShared) return 'shared';
    return 'default';
  };

  const getStatusText = () => {
    if (hasOfflineChanges) return 'Offline Changes';
    if (isOwner) return 'My Note';
    if (isShared) return 'Shared';
    return '';
  };

  const formatLastUpdated = () => {
    try {
      return formatDistanceToNow(new Date(note.lastUpdated), { addSuffix: true });
    } catch {
      return 'Recently';
    }
  };

  const truncateContent = (content) => {
    if (!content) return '';
    const plainText = content.replace(/<[^>]*>/g, '');
    return plainText.length > 150 ? plainText.substring(0, 150) + '...' : plainText;
  };

  return (
    <>
      <div className={`note-card ${getStatusColor()}`}>
        <div className="note-header">
          <div className="note-title" onClick={handleEdit}>
            <h3>{note.title}</h3>
            <span className={`status-badge ${getStatusColor()}`}>
              {getStatusText()}
            </span>
          </div>
          
          <div className="note-actions">
            <button 
              className="btn-actions"
              onClick={() => setShowActions(!showActions)}
            >
              ⋮
            </button>
            
            {showActions && (
              <div className="actions-dropdown">
                <button onClick={handleEdit} className="action-item">
                  ✏️ Edit
                </button>
                {isOwner && (
                  <>
                    <button onClick={() => setShowShareModal(true)} className="action-item">
                      📤 Share
                    </button>
                    <button 
                      onClick={handleDelete} 
                      className="action-item delete"
                      disabled={isDeleting}
                    >
                      {isDeleting ? '🗑️ Deleting...' : '🗑️ Delete'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="note-content" onClick={handleEdit}>
          <p>{truncateContent(note.content)}</p>
        </div>

        {note.tags && note.tags.length > 0 && (
          <div className="note-tags">
            {note.tags.map((tag, index) => (
              <span key={index} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="note-footer">
          <div className="note-meta">
            <span className="last-updated" title={note.lastUpdated}>
              Updated {formatLastUpdated()}
            </span>
            {note.history && note.history.length > 0 && (
              <span className="version-count">
                {note.history.length} version{note.history.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          
          {note.sharedWith && note.sharedWith.length > 0 && (
            <div className="shared-indicator">
              <span className="shared-count">
                Shared with {note.sharedWith.length} user{note.sharedWith.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Share Note</h3>
            <p>Enter email addresses separated by commas:</p>
            <input
              type="text"
              value={shareEmails}
              onChange={(e) => setShareEmails(e.target.value)}
              placeholder="email1@example.com, email2@example.com"
              className="share-input"
            />
            <div className="modal-actions">
              <button onClick={() => setShowShareModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button onClick={handleShare} className="btn-primary">
                Share
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default NoteCard;

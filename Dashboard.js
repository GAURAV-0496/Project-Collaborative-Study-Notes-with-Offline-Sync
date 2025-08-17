import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotes } from '../contexts/NotesContext';
import NoteCard from './NoteCard';
import CreateNoteModal from './CreateNoteModal';
import ActivityFeed from './ActivityFeed';
import './Dashboard.css';

const Dashboard = () => {
  const { currentUser, logout } = useAuth();
  const { notes, fetchNotes, offlineChanges, isOnline } = useNotes();
  const navigate = useNavigate();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all'); // all, owned, shared
  const [sortBy, setSortBy] = useState('lastUpdated'); // lastUpdated, title, createdAt

  useEffect(() => {
    if (currentUser) {
      fetchNotes();
    }
  }, [currentUser]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  };

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesFilter = filterType === 'all' || 
                         (filterType === 'owned' && note.ownerUid === currentUser?.uid) ||
                         (filterType === 'shared' && note.ownerUid !== currentUser?.uid);
    
    return matchesSearch && matchesFilter;
  });

  const sortedNotes = [...filteredNotes].sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title.localeCompare(b.title);
      case 'createdAt':
        return new Date(b.createdAt || b.lastUpdated) - new Date(a.createdAt || a.lastUpdated);
      case 'lastUpdated':
      default:
        return new Date(b.lastUpdated) - new Date(a.lastUpdated);
    }
  });

  const ownedNotes = notes.filter(note => note.ownerUid === currentUser?.uid);
  const sharedNotes = notes.filter(note => note.ownerUid !== currentUser?.uid);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h1>Study Notes</h1>
          <div className="user-info">
            <span>Welcome, {currentUser?.displayName}</span>
            <div className="status-indicator">
              <span className={`status-dot ${isOnline ? 'online' : 'offline'}`}></span>
              {isOnline ? 'Online' : 'Offline'}
            </div>
          </div>
        </div>
        
        <div className="header-right">
          {offlineChanges.length > 0 && (
            <div className="offline-indicator">
              <span className="offline-badge">
                {offlineChanges.length} offline change{offlineChanges.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
          <button onClick={handleLogout} className="btn-logout">
            Logout
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="sidebar">
          <div className="stats-cards">
            <div className="stat-card">
              <h3>{ownedNotes.length}</h3>
              <p>My Notes</p>
            </div>
            <div className="stat-card">
              <h3>{sharedNotes.length}</h3>
              <p>Shared Notes</p>
            </div>
            <div className="stat-card">
              <h3>{offlineChanges.length}</h3>
              <p>Pending Sync</p>
            </div>
          </div>

          <div className="filters">
            <h4>Filters</h4>
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Notes</option>
              <option value="owned">My Notes</option>
              <option value="shared">Shared Notes</option>
            </select>

            <h4>Sort By</h4>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-select"
            >
              <option value="lastUpdated">Last Updated</option>
              <option value="title">Title</option>
              <option value="createdAt">Created Date</option>
            </select>
          </div>

          <div className="activity-section">
            <h4>Recent Activity</h4>
            <ActivityFeed />
          </div>
        </div>

        <div className="main-content">
          <div className="toolbar">
            <div className="search-container">
              <input
                type="text"
                placeholder="Search notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            
            <button 
              onClick={() => setShowCreateModal(true)}
              className="btn-create-note"
            >
              + Create Note
            </button>
          </div>

          <div className="notes-grid">
            {sortedNotes.length === 0 ? (
              <div className="empty-state">
                <h3>No notes found</h3>
                <p>
                  {searchTerm || filterType !== 'all' 
                    ? 'Try adjusting your search or filters'
                    : 'Create your first note to get started!'
                  }
                </p>
                {!searchTerm && filterType === 'all' && (
                  <button 
                    onClick={() => setShowCreateModal(true)}
                    className="btn-primary"
                  >
                    Create Note
                  </button>
                )}
              </div>
            ) : (
              sortedNotes.map(note => (
                <NoteCard key={note.id} note={note} />
              ))
            )}
          </div>
        </div>
      </div>

      {showCreateModal && (
        <CreateNoteModal 
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;

# Collaborative Study Notes with Offline Sync

A modern, collaborative study notes application built with React and Firebase that supports real-time collaboration, offline editing, and automatic synchronization when reconnected.

## 🚀 Features

### Core Functionality
- **User Authentication**: Email/password and Google Sign-In support
- **Note Management**: Create, edit, delete, and organize notes
- **Rich Text Editor**: Full-featured editor with formatting options
- **Real-time Collaboration**: Share notes with other users
- **Offline Support**: Work without internet connection
- **Automatic Sync**: Changes sync when back online
- **Version History**: Track changes with detailed history
- **Activity Dashboard**: Monitor recent activities

### Advanced Features
- **Tagging System**: Organize notes with custom tags
- **Search & Filter**: Find notes quickly with advanced filtering
- **Responsive Design**: Works seamlessly on all devices
- **Conflict Resolution**: Basic conflict handling for offline edits
- **Firebase Optimization**: Efficient data usage for free plan

## 🛠️ Tech Stack

- **Frontend**: React 18, React Router 6
- **Backend**: Firebase (Authentication, Firestore)
- **Rich Text**: React Quill
- **Styling**: CSS3 with CSS Variables
- **State Management**: React Context API
- **Date Handling**: date-fns
- **Offline Storage**: localStorage

## 📋 Prerequisites

- Node.js 16+ and npm
- Firebase account
- Modern web browser with ES6+ support

## 🔧 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd collaborative-study-notes
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Firebase Configuration

#### Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Authentication and Firestore Database

#### Enable Authentication
1. In Firebase Console, go to Authentication > Sign-in method
2. Enable Email/Password authentication
3. Enable Google Sign-in (optional)

#### Configure Firestore
1. Go to Firestore Database
2. Create database in test mode (for development)
3. Set up security rules (see Security Rules section)

#### Update Configuration
1. Copy your Firebase config from Project Settings
2. Update `src/firebase/config.js`:

```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};
```

### 4. Start Development Server
```bash
npm start
```

The app will open at `http://localhost:3000`

## 🏗️ Project Structure

```
src/
├── components/          # React components
│   ├── ActivityFeed.js     # Recent activity display
│   ├── CreateNoteModal.js  # Note creation modal
│   ├── Dashboard.js        # Main dashboard
│   ├── Login.js           # Authentication login
│   ├── NoteCard.js        # Individual note display
│   ├── NoteEditor.js      # Note editing interface
│   ├── PrivateRoute.js    # Route protection
│   └── Signup.js          # User registration
├── contexts/            # React Context providers
│   ├── AuthContext.js     # Authentication state
│   └── NotesContext.js    # Notes management
├── firebase/            # Firebase configuration
│   └── config.js         # Firebase setup
├── App.js               # Main application component
└── index.js             # Application entry point
```

## 🔐 Security Rules

### Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Notes: owners can read/write, shared users can read
    match /notes/{noteId} {
      allow read: if request.auth != null && 
        (resource.data.ownerUid == request.auth.uid || 
         request.auth.uid in resource.data.sharedWith);
      allow write: if request.auth != null && 
        resource.data.ownerUid == request.auth.uid;
    }
    
    // Activity: users can read their own activities
    match /activity/{activityId} {
      allow read: if request.auth != null && 
        resource.data.actorUid == request.auth.uid;
      allow write: if request.auth != null && 
        request.auth.uid == resource.data.actorUid;
    }
  }
}
```

## 🔄 Offline Sync Strategy

### How It Works
1. **Local Storage**: Notes and changes stored in localStorage
2. **Change Tracking**: Offline changes tracked with unique IDs
3. **Sync Detection**: Automatic sync when connection restored
4. **Conflict Resolution**: Basic merging of offline changes

### Implementation Details
- Uses `navigator.onLine` to detect connection status
- Stores offline changes in `offlineChanges` array
- Batches writes to minimize Firebase usage
- Maintains data integrity with temporary IDs

### Offline Storage Keys
- `offline_notes`: Current notes state
- `offline_changes`: Pending changes to sync

## 📱 Firebase Free Plan Optimization

### Read Operations
- **Selective Queries**: Use `.select()` to fetch only needed fields
- **Limited Listeners**: Only subscribe to active notes
- **Pagination**: Load activities in chunks (20 items)

### Write Operations
- **Batch Writes**: Group multiple operations together
- **Delayed Sync**: Save changes locally, sync when online
- **History Limiting**: Keep only last 20 versions per note

### Storage Optimization
- **Efficient Data**: Store only essential information
- **Cleanup**: Remove old history entries automatically
- **Compression**: Minimize data size in localStorage

## 🎨 UI/UX Features

### Design System
- **CSS Variables**: Consistent theming and spacing
- **Responsive Grid**: Adaptive layouts for all screen sizes
- **Modern Components**: Clean, accessible interface
- **Color Coding**: Visual indicators for note types

### User Experience
- **Intuitive Navigation**: Clear hierarchy and flow
- **Real-time Feedback**: Immediate response to user actions
- **Accessibility**: Keyboard navigation and screen reader support
- **Mobile First**: Optimized for mobile devices

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Firebase Hosting
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Initialize: `firebase init hosting`
4. Deploy: `firebase deploy`

### Environment Variables
Create `.env` file for production:
```env
REACT_APP_FIREBASE_API_KEY=your-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-domain
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
```

## 🧪 Testing

### Run Tests
```bash
npm test
```

### Test Coverage
```bash
npm test -- --coverage --watchAll=false
```

## 🔧 Development

### Available Scripts
- `npm start`: Start development server
- `npm build`: Build for production
- `npm test`: Run test suite
- `npm eject`: Eject from Create React App

### Code Style
- ESLint configuration included
- Prettier formatting recommended
- Component-based architecture
- Context API for state management

## 📊 Performance Considerations

### Optimization Techniques
- **Lazy Loading**: Components loaded on demand
- **Memoization**: Prevent unnecessary re-renders
- **Efficient Queries**: Optimized Firestore queries
- **Bundle Splitting**: Separate vendor and app bundles

### Monitoring
- **Firebase Analytics**: Track user behavior
- **Performance Metrics**: Monitor app performance
- **Error Tracking**: Catch and log errors

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push branch: `git push origin feature-name`
5. Submit pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Common Issues
- **Firebase Connection**: Check API keys and project settings
- **Offline Sync**: Ensure localStorage is enabled
- **Authentication**: Verify Firebase Auth configuration

### Getting Help
- Check Firebase documentation
- Review React and Firebase best practices
- Open an issue for bugs or feature requests

## 🔮 Future Enhancements

### Planned Features
- **Real-time Collaboration**: Live editing with multiple users
- **Advanced Search**: Full-text search with filters
- **Export Options**: PDF, Markdown, and JSON export
- **Mobile App**: React Native version
- **Advanced Analytics**: Detailed usage insights

### Technical Improvements
- **Service Workers**: Better offline experience
- **IndexedDB**: Larger offline storage
- **WebSockets**: Real-time updates
- **Progressive Web App**: Installable web app

---

**Built with ❤️ using React and Firebase**

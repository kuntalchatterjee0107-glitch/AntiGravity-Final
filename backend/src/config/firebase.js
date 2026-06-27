const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

let db;
let auth;
let isMock = false;

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.FIREBASEPROJECTID;
const privateKey = process.env.FIREBASE_PRIVATE_KEY || process.env.FIREBASEPRIVATEKEY;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || process.env.FIREBASECLIENTEMAIL;

if (projectId && privateKey && clientEmail) {
  try {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: projectId,
          privateKey: privateKey.replace(/\\n/g, '\n'),
          clientEmail: clientEmail,
        }),
      });
    }
    db = admin.firestore();
    auth = admin.auth();
    console.log("Firebase Admin SDK initialized successfully.");
  } catch (error) {
    console.error("Error initializing Firebase Admin SDK. Falling back to local mock mode:", error);
    isMock = true;
  }
} else {
  console.log("Firebase configuration missing. Running in local Mock Database mode.");
  isMock = true;
}

if (isMock) {
  // Simple Mock Implementation of Firestore and Auth for easy local testing
  const mockDbPath = path.join(__dirname, '../../mock_db.json');
  
  const getMockData = () => {
    if (!fs.existsSync(mockDbPath)) {
      fs.writeFileSync(mockDbPath, JSON.stringify({ users: {}, journals: {}, wellness_insights: {}, chat_sessions: {} }, null, 2));
    }
    try {
      return JSON.parse(fs.readFileSync(mockDbPath, 'utf8'));
    } catch (e) {
      return { users: {}, journals: {}, wellness_insights: {}, chat_sessions: {} };
    }
  };

  const saveMockData = (data) => {
    fs.writeFileSync(mockDbPath, JSON.stringify(data, null, 2));
  };

  const createCollectionMock = (collectionName) => {
    return {
      doc: (docId) => {
        return {
          get: async () => {
            const data = getMockData();
            const docData = data[collectionName]?.[docId];
            return {
              exists: !!docData,
              data: () => docData
            };
          },
          set: async (val, options) => {
            const data = getMockData();
            if (!data[collectionName]) data[collectionName] = {};
            
            let finalVal = { ...val };
            if (options && options.merge) {
              finalVal = { ...data[collectionName][docId], ...val };
            }
            
            data[collectionName][docId] = finalVal;
            saveMockData(data);
            return { id: docId };
          },
          update: async (val) => {
            const data = getMockData();
            if (!data[collectionName]) data[collectionName] = {};
            data[collectionName][docId] = { ...data[collectionName][docId], ...val };
            saveMockData(data);
            return { id: docId };
          },
          delete: async () => {
            const data = getMockData();
            if (data[collectionName]) {
              delete data[collectionName][docId];
              saveMockData(data);
            }
            return true;
          }
        };
      },
      add: async (val) => {
        const data = getMockData();
        if (!data[collectionName]) data[collectionName] = {};
        const newId = 'mock_id_' + Math.random().toString(36).substr(2, 9);
        data[collectionName][newId] = { ...val, id: newId };
        saveMockData(data);
        return { id: newId, update: async (updateVal) => {
          const freshData = getMockData();
          freshData[collectionName][newId] = { ...freshData[collectionName][newId], ...updateVal };
          saveMockData(freshData);
        }};
      },
      where: function(field, op, value) {
        return {
          where: this.where,
          orderBy: function() { return this; },
          get: async () => {
            const data = getMockData();
            const docs = [];
            const col = data[collectionName] || {};
            for (const key in col) {
              if (op === '==' && col[key][field] === value) {
                docs.push({ id: key, data: () => col[key] });
              }
            }
            return {
              empty: docs.length === 0,
              docs: docs
            };
          }
        };
      },
      get: async () => {
        const data = getMockData();
        const docs = [];
        const col = data[collectionName] || {};
        for (const key in col) {
          docs.push({ id: key, data: () => col[key] });
        }
        return {
          empty: docs.length === 0,
          docs: docs
        };
      }
    };
  };

  db = {
    collection: (name) => createCollectionMock(name)
  };

  auth = {
    verifyIdToken: async (token) => {
      // In mock mode, support simulated tokens like "mock-token-uid123"
      if (token && token.startsWith('mock-token-')) {
        const uid = token.replace('mock-token-', '');
        return { uid, email: `${uid}@example.com`, name: uid };
      }
      throw new Error("Invalid mock token");
    }
  };
}

module.exports = {
  db,
  auth,
  admin: {
    firestore: {
      FieldValue: {
        serverTimestamp: () => new Date().toISOString()
      }
    }
  },
  isMock
};

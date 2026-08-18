import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json' with { type: "json" };

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

getDocs(collection(db, 'portfolio_projects')).then(snapshot => {
  snapshot.docs.forEach(doc => {
    console.log(`Firestore Project ID: ${doc.id}, Name: ${doc.data().name}`);
  });
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});

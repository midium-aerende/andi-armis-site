import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get } from 'firebase/database';
import { firebaseConfig } from './src/data.js';

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

get(ref(db, 'likes')).then(snapshot => {
  if (snapshot.exists()) {
    const data = snapshot.val();
    console.log("Likes keys:", Object.keys(data));
    for (const key of Object.keys(data)) {
      console.log(`Project ${key} has ${Object.keys(data[key]).length} likes`);
    }
  } else {
    console.log("No likes found");
  }
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});

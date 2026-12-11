import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, provider } from "./firebase";
import { initialData } from "./data";
import { getAboutSettings, getCollection, getGeneralSettings, listenForVisitor, storeVisitorIP, testConnection } from "./functions";
import { Settings } from "lucide-react";
import SiteBuilder from "./components/SiteBuilder";
import CustomCursor from "./components/CustomCursor";
import SakuraBreeze from "./components/SakuraBreeze";
import { BackgroundMusic, Experience, Hero, Skills, SoftwareMarquee, Testimonials } from "./components/ContentSections";
import { Projects } from "./components/Projects";
import { Contact, FAQ, Footer } from "./components/ContactSections";
export default function App() {
  const [coverTitle, setCoverTitle] = useState("");
  const [coverSubtitle, setCoverSubtitle] = useState("");
  const [aboutDescription, setAboutDescription] = useState("");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToastMessage, setAuthToastMessage] = useState("");
  const [visitorCount, setVisitorCount] = useState(0);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  const [experiences, setExperiences] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [portfolioProjects, setPortfolioProjects] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);

  const isAdmin = currentUser?.email?.toLowerCase() === 'andrisoamoi@gmail.com'.toLowerCase();

  useEffect(() => {
    // Global page load events
    testConnection();

    // One-time migration if requested or needed
    const hasMigrated = localStorage.getItem('firebase_migrated');
    if (!hasMigrated) {
      // Set to true by default to prevent visitors from failing migration writes.
      // Admins can still trigger migration manually via the Dojo Master Builder.
      localStorage.setItem('firebase_migrated', 'true');
    }

    storeVisitorIP();
    const unsubscribeVisitor = listenForVisitor((count: number) => setVisitorCount(count));

    // General settings
    getGeneralSettings().then((settings) => {
      if (settings) {
        setCoverTitle(settings.coverTitle);
        setCoverSubtitle(settings.coverSubtitle);
      } else {
        setCoverTitle(initialData.settings.coverTitle);
        setCoverSubtitle(initialData.settings.coverSubtitle);
      }
    }).catch(() => {
      setCoverTitle(initialData.settings.coverTitle);
      setCoverSubtitle(initialData.settings.coverSubtitle);
    });

    // About settings
    getAboutSettings().then((settings) => {
      if (settings) {
        setAboutDescription(settings.description);
      } else {
        setAboutDescription(initialData.settings.aboutDescription);
      }
    }).catch(() => {
      setAboutDescription(initialData.settings.aboutDescription);
    });

    // Fetch lists
    getCollection('experiences').then(data => {
      console.log("Fetched experiences:", data);
      if (data.length > 0) {
        setExperiences(data);
      } else {
        console.log("Experiences empty, using fallback.");
        setExperiences(initialData.experiencesPro.map((e, i) => ({ id: `exp_${i}`, role: e.poste, company: e.entreprise, date: e.periode, description: e.description, order: i })));
      }
    }).catch((err) => {
      console.error("Error fetching experiences:", err);
      setExperiences(initialData.experiencesPro.map((e, i) => ({ id: `exp_${i}`, role: e.poste, company: e.entreprise, date: e.periode, description: e.description, order: i })));
    });

    getCollection('skills').then(data => {
      console.log("Fetched skills:", data);
      if (data.length > 0) {
        setSkills(data);
      } else {
        console.log("Skills empty, using fallback.");
        setSkills(initialData.skills.map((s, i) => ({ id: `skill_${i}`, name: s.name, level: s.level, category: s.category, order: i })));
      }
    }).catch((err) => {
      console.error("Error fetching skills:", err);
      setSkills(initialData.skills.map((s, i) => ({ id: `skill_${i}`, name: s.name, level: s.level, category: s.category, order: i })));
    });

    getCollection('portfolio_projects').then(data => {
      console.log("Fetched projects:", data);
      if (data.length > 0) {
        setPortfolioProjects(data);
      } else {
        console.log("Projects empty, using fallback.");
        const initial = [
          ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
          ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
          ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
        ];
        setPortfolioProjects(initial);
      }
    }).catch((err) => {
      console.error("Error fetching projects:", err);
      const initial = [
        ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
        ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
        ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
      ];
      setPortfolioProjects(initial);
    });

    getCollection('faqs').then(data => {
      console.log("Fetched faqs from Firebase:", data);
      // If Firebase has fewer FAQs than initialData, it might be an incomplete migration
      if (data && data.length >= initialData.faqs.length) {
        // Filter out any invalid items
        const validFaqs = data.filter((f: any) => f.q && f.a);
        if (validFaqs.length > 0) {
          setFaqs(validFaqs);
        } else {
          console.log("Firebase FAQs invalid, using fallback.");
          setFaqs(initialData.faqs);
        }
      } else {
        console.log("FAQs empty or incomplete in Firebase, using fallback.");
        setFaqs(initialData.faqs);
      }
    }).catch((err) => {
      console.error("Error fetching faqs:", err);
      setFaqs(initialData.faqs);
    });

    getCollection('testimonials').then(data => {
      if (data && data.length > 0) {
        setTestimonials(data);
      } else {
        setTestimonials(initialData.testimonials);
      }
    }).catch(() => {
      setTestimonials(initialData.testimonials);
    });

    // Firebase Auth listener
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setAuthToastMessage(`Connecté en tant que ${user.displayName || 'Utilisateur anonyme'}`);
      } else {
        setAuthToastMessage("Veuillez vous connecter avec Google pour accéder à toutes les fonctionnalités.");
      }
    });

    return () => {
      unsubscribeVisitor();
      unsubscribeAuth();
    };
  }, []);

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      setCurrentUser(result.user);
      setAuthToastMessage(`Connecté en tant que ${result.user.displayName || 'Utilisateur anonyme'}`);
    } catch (error: any) {
      let message: string;
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        message = "Connexion annulée : la fenêtre de connexion a été fermée.";
      } else if (error.code === 'auth/unauthorized-domain') {
        message = `Connexion impossible depuis « ${window.location.hostname} » : ce domaine n'est pas autorisé dans Firebase (Authentication › Settings › Authorized domains). Utilisez localhost ou andi-armis.site.`;
      } else if (error.code === 'auth/popup-blocked') {
        message = "La fenêtre de connexion a été bloquée par le navigateur. Autorisez les pop-ups pour ce site.";
      } else if (error.code === 'unavailable' || error.code === 'auth/network-request-failed') {
        message = "Erreur de connexion : vous êtes hors ligne.";
      } else {
        message = `Erreur lors de la connexion : ${error.message}`;
      }
      setAuthToastMessage(message);
      alert(message); // use the fresh message, not the stale state value
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setAuthToastMessage("Déconnecté avec succès.");
    } catch (error: any) {
      const message = `Erreur lors de la déconnexion : ${error.message}`;
      setAuthToastMessage(message);
      alert(message);
    }
  };

  return (
    <div className="min-h-screen font-sans selection:bg-samurai-red/40 selection:text-white bg-[#0D0D10] text-white relative isolate overflow-x-hidden">
      <SakuraBreeze />
      <CustomCursor />
      <div className="grain-overlay" />
      
      {/* Decorative Vertical Label */}
      <div className="fixed left-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-8 z-40">
        <div className="w-px h-24 bg-gradient-to-b from-transparent via-samurai-red/50 to-transparent" />
        <span className="writing-vertical text-[10px] uppercase tracking-[0.4em] text-white/20 font-mono">
          Portfolio Andi Armis
        </span>
        <div className="w-px h-24 bg-gradient-to-b from-transparent via-samurai-red/50 to-transparent" />
      </div>

      <Hero coverTitle={coverTitle} coverSubtitle={coverSubtitle} aboutDescription={aboutDescription} />
      
      <BackgroundMusic />

      {isAdmin && (
        <motion.button
          initial={{ x: 100 }}
          animate={{ x: 0 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsBuilderOpen(true)}
          className="fixed right-8 top-8 z-[60] flex items-center gap-3 px-6 py-3 bg-samurai-ink border border-samurai-red/30 text-white hover:border-samurai-red transition-all duration-300 shadow-2xl backdrop-blur-md group"
        >
          <Settings size={18} className="text-samurai-red group-hover:rotate-90 transition-transform duration-500" />
          <span className="text-[10px] font-mono uppercase tracking-[0.2em]">Dojo Master Builder</span>
        </motion.button>
      )}

      <SiteBuilder 
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        currentSettings={{
          coverTitle,
          coverSubtitle,
          aboutDescription,
          experiences,
          skills,
          portfolioProjects,
          faqs,
          testimonials
        }}
        onUpdate={(newSettings) => {
          if (newSettings.coverTitle !== undefined) setCoverTitle(newSettings.coverTitle);
          if (newSettings.coverSubtitle !== undefined) setCoverSubtitle(newSettings.coverSubtitle);
          if (newSettings.aboutDescription !== undefined) setAboutDescription(newSettings.aboutDescription);
          if (newSettings.experiences !== undefined) setExperiences(newSettings.experiences);
          if (newSettings.skills !== undefined) setSkills(newSettings.skills);
          if (newSettings.portfolioProjects !== undefined) setPortfolioProjects(newSettings.portfolioProjects);
          if (newSettings.faqs !== undefined) setFaqs(newSettings.faqs);
          if (newSettings.testimonials !== undefined) setTestimonials(newSettings.testimonials);
        }}
      />

      <main className="max-w-5xl mx-auto px-6 py-12 md:py-32 space-y-32 relative z-10">
        <Experience experiences={experiences} />
        <div className="blade-divider" />
        <Skills skills={skills} />
        <div className="blade-divider" />
        <Projects portfolioProjects={portfolioProjects} />
        <div className="blade-divider" />
        <Testimonials testimonials={testimonials} />
        <div className="blade-divider" />
        <FAQ
          faqs={faqs}
          image={portfolioProjects.find(project => project.image)?.image}
        />
        <div className="blade-divider" />
        <Contact />
      </main>
      
      <Footer currentUser={currentUser} onSignIn={signInWithGoogle} onSignOut={signOutUser} visitorCount={visitorCount} />
      
      <SoftwareMarquee />
    </div>
  );
}

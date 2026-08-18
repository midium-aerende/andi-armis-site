import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Save, Loader2, Settings, Info, Plus, Trash2, Edit2, 
  Briefcase, Code2, Palette, HelpCircle, Layout, ChevronRight,
  ArrowUp, ArrowDown, RefreshCw, MessageSquare
} from 'lucide-react';
import { initialData } from '../data';
import { 
  updateGeneralSettings, 
  updateAboutSettings, 
  saveDocument, 
  deleteDocument,
  getCollection,
  getGeneralSettings,
  getAboutSettings
} from '../functions';

interface BuilderProps {
  isOpen?: boolean;
  onClose?: () => void;
  currentSettings?: {
    coverTitle: string;
    coverSubtitle: string;
    aboutDescription: string;
    experiences: any[];
    skills: any[];
    portfolioProjects: any[];
    faqs: any[];
    testimonials: any[];
  };
  onUpdate?: (newSettings: any) => void;
}

type Tab = 'general' | 'experiences' | 'skills' | 'projects' | 'faqs' | 'testimonials';

export default function SiteBuilder({ isOpen = true, onClose, currentSettings, onUpdate }: BuilderProps) {
  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(!currentSettings);
  const [confirmAction, setConfirmAction] = useState<{ message: string, onConfirm: () => void } | null>(null);

  // Local states for editing
  const [general, setGeneral] = useState({
    coverTitle: currentSettings?.coverTitle || '',
    coverSubtitle: currentSettings?.coverSubtitle || '',
    aboutDescription: currentSettings?.aboutDescription || ''
  });

  const [experiences, setExperiences] = useState(currentSettings?.experiences ? [...currentSettings.experiences] : []);
  const [skills, setSkills] = useState(currentSettings?.skills ? [...currentSettings.skills] : []);
  const [projects, setProjects] = useState(currentSettings?.portfolioProjects ? [...currentSettings.portfolioProjects] : []);
  const [faqs, setFaqs] = useState(currentSettings?.faqs ? [...currentSettings.faqs] : []);
  const [testimonials, setTestimonials] = useState(currentSettings?.testimonials ? [...currentSettings.testimonials] : []);

  // Fetch data if not provided (standalone mode)
  useEffect(() => {
    if (!currentSettings) {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          const { testConnection } = await import('../functions');
          await testConnection();
          const [gen, about, exp, sk, proj, fq] = await Promise.all([
            getGeneralSettings(),
            getAboutSettings(),
            getCollection('experiences'),
            getCollection('skills'),
            getCollection('portfolio_projects'),
            getCollection('faqs'),
            getCollection('testimonials')
          ]);

          const settings = {
            coverTitle: gen?.coverTitle || initialData.settings.coverTitle,
            coverSubtitle: gen?.coverSubtitle || initialData.settings.coverSubtitle,
            aboutDescription: about?.description || initialData.settings.aboutDescription,
            experiences: exp.length > 0 ? exp : initialData.experiencesPro.map(e => ({ id: `exp_${e.id}`, role: e.poste, company: e.entreprise, date: e.periode, description: e.description, order: e.id })),
            skills: sk.length > 0 ? sk : initialData.skills.map((s, i) => ({ id: `skill_${i}`, name: s.name, level: s.level, category: s.name.includes('Blender') ? "Création & 3D" : "Développement", order: i })),
            portfolioProjects: proj.length > 0 ? proj : [
              ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
              ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
              ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
            ],
            faqs: fq.length > 0 ? fq : initialData.faqs,
            testimonials: testimonials.length > 0 ? testimonials : initialData.testimonials
          };

          setGeneral({
            coverTitle: settings.coverTitle,
            coverSubtitle: settings.coverSubtitle,
            aboutDescription: settings.aboutDescription
          });
          setExperiences(settings.experiences);
          setSkills(settings.skills);
          setProjects(settings.portfolioProjects);
          setFaqs(settings.faqs);
          setTestimonials(settings.testimonials);
        } catch (error) {
          console.error("Error fetching builder data:", error);
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [currentSettings]);

  // Sync local state when props change
  useEffect(() => {
    if (currentSettings) {
      setGeneral({
        coverTitle: currentSettings.coverTitle,
        coverSubtitle: currentSettings.coverSubtitle,
        aboutDescription: currentSettings.aboutDescription
      });
      setExperiences([...currentSettings.experiences]);
      setSkills([...currentSettings.skills]);
      setProjects([...currentSettings.portfolioProjects]);
      setFaqs([...currentSettings.faqs]);
      setTestimonials([...currentSettings.testimonials]);
    }
  }, [currentSettings]);

  const handleSaveGeneral = async () => {
    setIsSaving(true);
    try {
      await updateGeneralSettings({ coverTitle: general.coverTitle, coverSubtitle: general.coverSubtitle });
      await updateAboutSettings({ description: general.aboutDescription });
      if (onUpdate) onUpdate(general);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleMigrate = async () => {
    setConfirmAction({
      message: 'Voulez-vous écraser les données Firebase avec les données locales (data.ts) ?',
      onConfirm: async () => {
        setIsSaving(true);
        try {
          const { migrateDataToFirebase } = await import('../functions');
          const success = await migrateDataToFirebase();
          if (success) {
            window.location.reload();
          }
        } catch (error) {
          console.error(error);
        } finally {
          setIsSaving(false);
          setConfirmAction(null);
        }
      }
    });
  };

  const handleSyncAll = async () => {
    setConfirmAction({
      message: 'Cela va écraser les données actuelles dans Firebase par les données par défaut de data.ts. Continuer ?',
      onConfirm: async () => {
        setIsSaving(true);
        try {
          // 1. Settings
          await updateGeneralSettings({ 
            coverTitle: initialData.settings.coverTitle, 
            coverSubtitle: initialData.settings.coverSubtitle 
          });
          await updateAboutSettings({ 
            description: initialData.settings.aboutDescription 
          });

          // 2. Experiences
          for (const exp of initialData.experiencesPro) {
            const id = `exp_${exp.id}`;
            await saveDocument('experiences', id, {
              role: exp.poste,
              company: exp.entreprise,
              date: exp.periode,
              description: exp.description,
              order: exp.id
            });
          }

          // 3. Skills
          for (let i = 0; i < initialData.skills.length; i++) {
            const s = initialData.skills[i];
            const id = `skill_${i}`;
            await saveDocument('skills', id, {
              name: s.name,
              level: s.level,
              category: s.name.includes('Blender') || s.name.includes('Photoshop') || s.name.includes('Illustrator') || s.name.includes('SolidWorks') || s.name.includes('AfterEffect') ? "Création & 3D" : "Développement",
              order: i
            });
          }

          // 4. Projects
          const projectsToSync = [
            ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
            ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
            ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
          ];
          for (const p of projectsToSync) {
            const { id, ...data } = p;
            await saveDocument('portfolio_projects', id, data);
          }

          // 5. FAQs
          for (const faq of initialData.faqs) {
            const { id, ...data } = faq;
            await saveDocument('faqs', id, data);
          }

          // 6. Testimonials
          for (const test of initialData.testimonials) {
            const { id, ...data } = test;
            await saveDocument('testimonials', id, data);
          }

          // Refresh everything
          const [newExp, newSkills, newProj, newFaqs, newTest, newGen, newAbout] = await Promise.all([
            getCollection('experiences'),
            getCollection('skills'),
            getCollection('portfolio_projects'),
            getCollection('faqs'),
            getCollection('testimonials'),
            updateGeneralSettings({ coverTitle: initialData.settings.coverTitle, coverSubtitle: initialData.settings.coverSubtitle }),
            updateAboutSettings({ description: initialData.settings.aboutDescription })
          ]);

          const finalSettings = {
            coverTitle: initialData.settings.coverTitle,
            coverSubtitle: initialData.settings.coverSubtitle,
            aboutDescription: initialData.settings.aboutDescription,
            experiences: newExp,
            skills: newSkills,
            portfolioProjects: newProj,
            faqs: newFaqs,
            testimonials: newTest
          };

          if (onUpdate) onUpdate(finalSettings);
          
          setGeneral({
            coverTitle: finalSettings.coverTitle,
            coverSubtitle: finalSettings.coverSubtitle,
            aboutDescription: finalSettings.aboutDescription
          });
          setExperiences(finalSettings.experiences);
          setSkills(finalSettings.skills);
          setProjects(finalSettings.portfolioProjects);
          setFaqs(finalSettings.faqs);
          setTestimonials(finalSettings.testimonials);

          // alert('Synchronisation terminée avec succès !');
        } catch (error) {
          console.error(error);
          // alert('Erreur lors de la synchronisation.');
        } finally {
          setIsSaving(false);
          setConfirmAction(null);
        }
      }
    });
  };

  const handleAddItem = (type: Tab) => {
    const id = `new_${Date.now()}`;
    if (type === 'experiences') {
      const newItem = { id, role: 'Nouveau Rôle', company: 'Entreprise', date: '2024 - Présent', description: 'Description...', order: experiences.length };
      setExperiences([...experiences, newItem]);
    } else if (type === 'skills') {
      const newItem = { id, name: 'Nouvelle Compétence', level: 80, category: 'Développement', order: skills.length };
      setSkills([...skills, newItem]);
    } else if (type === 'projects') {
      const newItem = { id, name: 'Nouveau Projet', desc: 'Description...', category: 'Web & Interactif', image: 'https://picsum.photos/seed/project/800/600', link: '', order: -1 };
      setProjects([newItem, ...projects]);
    } else if (type === 'faqs') {
      const newItem = { id, q: 'Nouvelle Question', a: 'Réponse...', order: faqs.length };
      setFaqs([...faqs, newItem]);
    } else if (type === 'testimonials') {
      const newItem = { id, name: 'Client', role: 'Role', content: 'Super travail...', order: testimonials.length };
      setTestimonials([...testimonials, newItem]);
    }
  };

  const handleUpdateItem = (type: Tab, id: string, field: string, value: any) => {
    if (type === 'experiences') {
      setExperiences(experiences.map(item => item.id === id ? { ...item, [field]: value } : item));
    } else if (type === 'skills') {
      setSkills(skills.map(item => item.id === id ? { ...item, [field]: value } : item));
    } else if (type === 'projects') {
      setProjects(projects.map(item => item.id === id ? { ...item, [field]: value } : item));
    } else if (type === 'faqs') {
      setFaqs(faqs.map(item => item.id === id ? { ...item, [field]: value } : item));
    } else if (type === 'testimonials') {
      setTestimonials(testimonials.map(item => item.id === id ? { ...item, [field]: value } : item));
    }
  };

  const handleDeleteItem = async (type: Tab, id: string) => {
    setConfirmAction({
      message: 'Êtes-vous sûr de vouloir supprimer cet élément ?',
      onConfirm: async () => {
        const collectionMap: Record<string, string> = {
          experiences: 'experiences',
          skills: 'skills',
          projects: 'portfolio_projects',
          faqs: 'faqs',
          testimonials: 'testimonials'
        };

        if (!id.startsWith('new_')) {
          await deleteDocument(collectionMap[type], id);
        }

        if (type === 'experiences') setExperiences(experiences.filter(i => i.id !== id));
        if (type === 'skills') setSkills(skills.filter(i => i.id !== id));
        if (type === 'projects') setProjects(projects.filter(i => i.id !== id));
        if (type === 'faqs') setFaqs(faqs.filter(i => i.id !== id));
        if (type === 'testimonials') setTestimonials(testimonials.filter(i => i.id !== id));
        
        setConfirmAction(null);
      }
    });
  };

  const handleMoveItem = (type: Tab, index: number, direction: number) => {
    if (type === 'experiences') {
      const newExperiences = [...experiences];
      const [movedItem] = newExperiences.splice(index, 1);
      newExperiences.splice(index + direction, 0, movedItem);
      setExperiences(newExperiences);
    } else if (type === 'projects') {
      const newProjects = [...projects];
      const [movedItem] = newProjects.splice(index, 1);
      newProjects.splice(index + direction, 0, movedItem);
      setProjects(newProjects);
    } else if (type === 'skills') {
      const newSkills = [...skills];
      const [movedItem] = newSkills.splice(index, 1);
      newSkills.splice(index + direction, 0, movedItem);
      setSkills(newSkills);
    } else if (type === 'faqs') {
      const newFaqs = [...faqs];
      const [movedItem] = newFaqs.splice(index, 1);
      newFaqs.splice(index + direction, 0, movedItem);
      setFaqs(newFaqs);
    } else if (type === 'testimonials') {
      const newTest = [...testimonials];
      const [movedItem] = newTest.splice(index, 1);
      newTest.splice(index + direction, 0, movedItem);
      setTestimonials(newTest);
    }
  };

  const handleSaveList = async (type: Tab) => {
    setIsSaving(true);
    const collectionMap: Record<string, string> = {
      experiences: 'experiences',
      skills: 'skills',
      projects: 'portfolio_projects',
      faqs: 'faqs',
      testimonials: 'testimonials'
    };
    
    const listMap: Record<string, any[]> = {
      experiences,
      skills,
      projects,
      faqs,
      testimonials
    };

    try {
      const items = listMap[type];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const { id, ...data } = item;
        data.order = i;
        const finalId = id.startsWith('new_') ? docIdFromName(item.name || item.role || item.q || item.content) : id;
        await saveDocument(collectionMap[type], finalId, data);
      }
      
      // Refresh data
      const updatedList = await getCollection(collectionMap[type]);
      if (onUpdate) onUpdate({ [type === 'projects' ? 'portfolioProjects' : type]: updatedList });
      
      if (type === 'experiences') setExperiences(updatedList);
      if (type === 'skills') setSkills(updatedList);
      if (type === 'projects') setProjects(updatedList);
      if (type === 'faqs') setFaqs(updatedList);
      if (type === 'testimonials') setTestimonials(updatedList);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const docIdFromName = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Math.random().toString(36).substr(2, 5);
  };

  const tabs = [
    { id: 'general', label: 'Général', icon: <Layout size={14} /> },
    { id: 'experiences', label: 'Expériences', icon: <Briefcase size={14} /> },
    { id: 'skills', label: 'Compétences', icon: <Code2 size={14} /> },
    { id: 'projects', label: 'Projets', icon: <Palette size={14} /> },
    { id: 'testimonials', label: 'Avis', icon: <MessageSquare size={14} /> },
    { id: 'faqs', label: 'FAQ', icon: <HelpCircle size={14} /> },
  ];

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-samurai-ink flex flex-col items-center justify-center gap-4">
        <Loader2 className="text-samurai-red animate-spin" size={40} />
        <p className="text-white/40 font-mono text-xs uppercase tracking-widest">Initialisation du Dojo...</p>
      </div>
    );
  }

  return (
    <>
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center md:p-4 bg-black/90 backdrop-blur-md"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-samurai-ink md:border border-white/10 w-full h-full md:max-w-5xl md:h-[85vh] flex flex-col overflow-hidden md:shadow-2xl md:rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 md:p-6 border-b border-white/5 flex items-center justify-between bg-black/20 z-10">
              <div className="flex items-center gap-3 md:gap-4">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-samurai-red/10 border border-samurai-red/20 flex items-center justify-center shrink-0">
                  <Settings className="text-samurai-red" size={16} />
                </div>
                <div>
                  <h2 className="text-base md:text-xl font-serif font-bold text-white uppercase tracking-widest leading-tight">Dojo Builder</h2>
                  <p className="hidden md:block text-[10px] font-mono text-white/40 uppercase tracking-widest">Gestionnaire de Structure & Contenu</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-4">
                <button 
                  onClick={handleMigrate}
                  disabled={isSaving}
                  className="flex items-center gap-2 p-2 md:px-4 md:py-2 bg-samurai-red/10 border border-samurai-red/30 text-samurai-red hover:bg-samurai-red/20 transition-all text-[10px] font-mono uppercase tracking-widest disabled:opacity-50"
                  title="Migrer les données locales de data.ts vers Firebase"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  <span className="hidden md:inline">Migrer data.ts</span>
                </button>
                <button 
                  onClick={handleSyncAll}
                  disabled={isSaving}
                  className="flex items-center gap-2 p-2 md:px-4 md:py-2 bg-white/5 border border-white/10 text-white/40 hover:text-samurai-red hover:border-samurai-red/50 transition-all text-[10px] font-mono uppercase tracking-widest disabled:opacity-50"
                  title="Synchroniser avec les données par défaut de data.ts"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  <span className="hidden md:inline">Sync Initial Data</span>
                </button>
                {onClose && (
                  <button onClick={onClose} className="w-8 h-8 md:w-10 md:h-10 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 transition-all rounded-full bg-white/5 md:bg-transparent md:rounded-none shrink-0">
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-1 overflow-hidden flex-col md:flex-row relative">
              {/* Sidebar Tabs (Desktop) / Bottom Bar (Mobile) */}
              <div className="md:w-64 border-t md:border-t-0 md:border-r border-white/5 bg-[#0a0a0a] md:bg-black/10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-4 flex md:flex-col gap-3 md:gap-2 overflow-x-auto no-scrollbar md:overflow-visible order-last md:order-first z-20 snap-x snap-mandatory">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as Tab)}
                    className={`snap-start shrink-0 w-[calc((100vw-3.5rem)/3)] md:w-full flex flex-col md:flex-row items-center justify-center md:justify-start gap-1.5 md:gap-3 py-3 px-2 md:px-4 md:py-3 text-[10px] md:text-xs uppercase tracking-widest transition-all rounded-xl md:rounded-none ${
                      activeTab === tab.id 
                        ? 'text-samurai-red md:bg-samurai-red md:text-white font-bold' 
                        : 'text-white/40 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {React.cloneElement(tab.icon, { size: 18, className: activeTab === tab.id ? 'md:text-white' : '' })}
                    <span className="mt-1 md:mt-0">{tab.label}</span>
                    {activeTab === tab.id && <ChevronRight size={14} className="hidden md:block ml-auto" />}
                  </button>
                ))}
              </div>

              {/* Content Area */}
              <div className="flex-1 flex flex-col overflow-hidden bg-samurai-ink/50">
                <div className="flex-1 overflow-y-auto p-4 md:p-8 no-scrollbar pb-24 md:pb-8">
                  <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-8"
                  >
                    {activeTab === 'general' && (
                      <div className="space-y-6">
                        <SectionHeader title="Paramètres de Couverture" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                          <Input label="Titre Principal" value={general.coverTitle} onChange={v => setGeneral({...general, coverTitle: v})} />
                          <Input label="Sous-titre" value={general.coverSubtitle} onChange={v => setGeneral({...general, coverSubtitle: v})} />
                        </div>
                        <SectionHeader title="Section À Propos" />
                        <TextArea label="Description (HTML autorisé)" value={general.aboutDescription} onChange={v => setGeneral({...general, aboutDescription: v})} />
                      </div>
                    )}

                    {activeTab === 'experiences' && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <SectionHeader title="Liste des Expériences" />
                          <AddButton onClick={() => handleAddItem('experiences')} />
                        </div>
                        <div className="space-y-4">
                          {experiences.map((exp, idx) => (
                            <div key={exp.id}>
                              <ItemCard 
                                onDelete={() => handleDeleteItem('experiences', exp.id)}
                                onMoveUp={idx > 0 ? () => handleMoveItem('experiences', idx, -1) : undefined}
                                onMoveDown={idx < experiences.length - 1 ? () => handleMoveItem('experiences', idx, 1) : undefined}
                              >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <Input label="Rôle" value={exp.role} onChange={v => handleUpdateItem('experiences', exp.id, 'role', v)} />
                                  <Input label="Entreprise" value={exp.company} onChange={v => handleUpdateItem('experiences', exp.id, 'company', v)} />
                                  <Input label="Période" value={exp.date} onChange={v => handleUpdateItem('experiences', exp.id, 'date', v)} />
                                </div>
                                <TextArea label="Description" value={exp.description} onChange={v => handleUpdateItem('experiences', exp.id, 'description', v)} />
                              </ItemCard>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTab === 'skills' && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <SectionHeader title="Maîtrise Technique" />
                          <AddButton onClick={() => handleAddItem('skills')} />
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                          {skills.map((skill, idx) => (
                            <div key={skill.id}>
                              <ItemCard 
                                onDelete={() => handleDeleteItem('skills', skill.id)}
                                onMoveUp={idx > 0 ? () => handleMoveItem('skills', idx, -1) : undefined}
                                onMoveDown={idx < skills.length - 1 ? () => handleMoveItem('skills', idx, 1) : undefined}
                              >
                                <Input label="Nom" value={skill.name} onChange={v => handleUpdateItem('skills', skill.id, 'name', v)} />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <Select 
                                    label="Catégorie" 
                                    value={skill.category} 
                                    options={["Développement", "Création & 3D"]} 
                                    onChange={v => handleUpdateItem('skills', skill.id, 'category', v)} 
                                  />
                                  <RangeInput label="Niveau" value={skill.level} onChange={v => handleUpdateItem('skills', skill.id, 'level', v)} />
                                </div>
                              </ItemCard>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTab === 'projects' && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <SectionHeader title="Portfolio Chroniques" />
                          <AddButton onClick={() => handleAddItem('projects')} />
                        </div>
                        <div className="space-y-4">
                          {projects.map((proj, idx) => (
                            <div key={proj.id}>
                              <ItemCard 
                                onDelete={() => handleDeleteItem('projects', proj.id)}
                                onMoveUp={idx > 0 ? () => handleMoveItem('projects', idx, -1) : undefined}
                                onMoveDown={idx < projects.length - 1 ? () => handleMoveItem('projects', idx, 1) : undefined}
                              >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <Input label="Nom du Projet" value={proj.name} onChange={v => handleUpdateItem('projects', proj.id, 'name', v)} />
                                  <Select 
                                    label="Catégorie" 
                                    value={proj.category} 
                                    options={["Web & Interactif", "Vidéo & Animation", "Design Graphique"]} 
                                    onChange={v => handleUpdateItem('projects', proj.id, 'category', v)} 
                                  />
                                  <Input label="Image URL" value={proj.image} onChange={v => handleUpdateItem('projects', proj.id, 'image', v)} />
                                  <Input label="Lien / Source" value={proj.link} onChange={v => handleUpdateItem('projects', proj.id, 'link', v)} />
                                </div>
                                <TextArea label="Description" value={proj.desc} onChange={v => handleUpdateItem('projects', proj.id, 'desc', v)} />
                              </ItemCard>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTab === 'faqs' && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <SectionHeader title="Questions Fréquentes" />
                          <AddButton onClick={() => handleAddItem('faqs')} />
                        </div>
                        <div className="space-y-4">
                          {faqs.map((faq, idx) => (
                            <div key={faq.id}>
                              <ItemCard 
                                onDelete={() => handleDeleteItem('faqs', faq.id)}
                                onMoveUp={idx > 0 ? () => handleMoveItem('faqs', idx, -1) : undefined}
                                onMoveDown={idx < faqs.length - 1 ? () => handleMoveItem('faqs', idx, 1) : undefined}
                              >
                                <Input label="Question" value={faq.q} onChange={v => handleUpdateItem('faqs', faq.id, 'q', v)} />
                                <TextArea label="Réponse" value={faq.a} onChange={v => handleUpdateItem('faqs', faq.id, 'a', v)} />
                              </ItemCard>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTab === 'testimonials' && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <SectionHeader title="Avis Clients" />
                          <AddButton onClick={() => handleAddItem('testimonials')} />
                        </div>
                        <div className="space-y-4">
                          {testimonials.map((t, idx) => (
                            <div key={t.id}>
                              <ItemCard 
                                onDelete={() => handleDeleteItem('testimonials', t.id)}
                                onMoveUp={idx > 0 ? () => handleMoveItem('testimonials', idx, -1) : undefined}
                                onMoveDown={idx < testimonials.length - 1 ? () => handleMoveItem('testimonials', idx, 1) : undefined}
                              >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <Input label="Nom du Client" value={t.name} onChange={v => handleUpdateItem('testimonials', t.id, 'name', v)} />
                                  <Input label="Rôle / Entreprise" value={t.role} onChange={v => handleUpdateItem('testimonials', t.id, 'role', v)} />
                                </div>
                                <TextArea label="Contenu de l'avis" value={t.content} onChange={v => handleUpdateItem('testimonials', t.id, 'content', v)} />
                              </ItemCard>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
                </div>
                
                {/* Save Button outside scrollview */}
                <div className="p-4 md:p-6 border-t border-white/5 bg-samurai-ink/95 backdrop-blur-md flex justify-end shrink-0 z-10">
                  <SaveButton 
                    onClick={() => {
                      if (activeTab === 'general') handleSaveGeneral();
                      else handleSaveList(activeTab);
                    }} 
                    loading={isSaving} 
                    className="w-full md:w-auto" 
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    
    {confirmAction && (
      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <div className="bg-samurai-ink border border-white/10 p-6 max-w-md w-full shadow-2xl">
          <h3 className="text-lg font-serif font-bold text-white mb-4">Confirmation</h3>
          <p className="text-white/60 text-sm mb-8">{confirmAction.message}</p>
          <div className="flex justify-end gap-4">
            <button 
              onClick={() => setConfirmAction(null)}
              className="px-4 py-2 text-xs font-mono uppercase tracking-widest text-white/40 hover:text-white transition-colors"
            >
              Annuler
            </button>
            <button 
              onClick={confirmAction.onConfirm}
              className="px-4 py-2 bg-samurai-red text-white text-xs font-mono uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
            >
              Confirmer
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 text-white/40 text-[10px] font-mono uppercase tracking-widest border-b border-white/5 pb-2">
      <Info size={12} />
      <span>{title}</span>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string, value: any, onChange: (v: string) => void, type?: string }) {
  return (
    <div className="space-y-2">
      <label className="text-[9px] font-mono text-white/20 uppercase tracking-widest">{label}</label>
      <input 
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors"
      />
    </div>
  );
}

function RangeInput({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-[9px] font-mono text-white/20 uppercase tracking-widest">{label}</label>
        <span className="text-[10px] font-mono text-samurai-red font-bold">{value}%</span>
      </div>
      <div className="group relative h-10 flex items-center">
        <div className="absolute inset-0 flex items-center pointer-events-none">
          <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
            <div 
              className="h-full bg-samurai-red/30 transition-all duration-300" 
              style={{ width: `${value}%` }}
            />
          </div>
        </div>
        <input 
          type="range"
          min="0"
          max="100"
          step="1"
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value))}
          className="relative w-full h-full bg-transparent appearance-none cursor-pointer z-10 accent-samurai-red"
        />
      </div>
    </div>
  );
}

function TextArea({ label, value, onChange }: { label: string, value: any, onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <label className="text-[9px] font-mono text-white/20 uppercase tracking-widest">{label}</label>
      <textarea 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        className="w-full bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors resize-none"
      />
    </div>
  );
}

function Select({ label, value, options, onChange }: { label: string, value: any, options: string[], onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <label className="text-[9px] font-mono text-white/20 uppercase tracking-widest">{label}</label>
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors appearance-none"
      >
        {options.map(opt => <option key={opt} value={opt} className="bg-samurai-ink">{opt}</option>)}
      </select>
    </div>
  );
}

function ItemCard({ children, onDelete, onMoveUp, onMoveDown }: { children: React.ReactNode, onDelete: () => void | Promise<void>, onMoveUp?: () => void, onMoveDown?: () => void }) {
  return (
    <div className="relative bg-white/[0.02] border border-white/5 p-4 md:p-6 group/card hover:border-white/10 transition-all mt-4">
      <div className="absolute -top-3 -right-3 flex gap-1 z-10">
        {onMoveUp && (
          <button 
            onClick={onMoveUp}
            className="w-8 h-8 bg-samurai-ink border border-white/10 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:border-white/50 transition-colors md:opacity-0 md:group-hover/card:opacity-100"
          >
            <ArrowUp size={14} />
          </button>
        )}
        {onMoveDown && (
          <button 
            onClick={onMoveDown}
            className="w-8 h-8 bg-samurai-ink border border-white/10 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:border-white/50 transition-colors md:opacity-0 md:group-hover/card:opacity-100"
          >
            <ArrowDown size={14} />
          </button>
        )}
        <button 
          onClick={() => onDelete()}
          className="w-8 h-8 bg-samurai-ink border border-white/10 rounded-full flex items-center justify-center text-white/40 hover:text-samurai-red hover:border-samurai-red/50 transition-colors md:opacity-0 md:group-hover/card:opacity-100"
        >
          <Trash2 size={14} />
        </button>
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 text-white/40 hover:text-white hover:border-samurai-red/50 transition-all text-[10px] font-mono uppercase tracking-widest"
    >
      <Plus size={14} />
      Ajouter
    </button>
  );
}

function SaveButton({ onClick, loading, className = "" }: { onClick: () => void, loading: boolean, className?: string }) {
  return (
    <button 
      onClick={onClick}
      disabled={loading}
      className={`group relative px-8 py-3 bg-samurai-red text-white font-medium transition-all duration-500 overflow-hidden disabled:opacity-50 ${className}`}
    >
      <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
      <span className="relative z-10 text-[10px] uppercase tracking-[0.3em] flex items-center justify-center gap-3">
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        {loading ? 'Sauvegarde...' : 'Enregistrer la section'}
      </span>
    </button>
  );
}

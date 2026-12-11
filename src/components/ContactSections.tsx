import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Eye, Facebook, Github, Linkedin, Loader2, Mail, MapPin, Phone, Send } from "lucide-react";
import emailjs from "@emailjs/browser";
import { initialData } from "../data";
import { DynamicTextReveal } from "./DynamicTextReveal";
import { CONSTRUCTION_VARIANTS, STAGGER_VARIANTS } from "../animationUtils";

export function FAQ({ faqs, image }: { faqs: any[]; image?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const fallbackImage = initialData.graphicProjects[0]?.image;
  const [imageSrc, setImageSrc] = useState<string | undefined>(image || fallbackImage);
  const [hasTriedFallback, setHasTriedFallback] = useState(false);

  useEffect(() => {
    setImageSrc(image || fallbackImage);
    setHasTriedFallback(false);
  }, [image, fallbackImage]);

  console.log("FAQ Component rendering with faqs:", faqs);

  if (!faqs || faqs.length === 0) {
    console.log("FAQ Component: faqs array is empty or null");
    return null;
  }

  return (
    <section className="py-20">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="flex items-center gap-4 mb-12"
      >
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Questions Fréquentes
        </DynamicTextReveal>
      </motion.div>

      <div className="grid md:grid-cols-5 md:gap-6 lg:gap-12 items-start">
        <motion.div variants={STAGGER_VARIANTS} className="md:col-span-2 md:sticky md:top-12">
          <div className="relative overflow-hidden border border-white/5 aspect-[3/4]">
            {imageSrc && (
              <img
                src={imageSrc}
                alt="Projet de création 3D"
                className="w-full h-full object-cover opacity-40 hover:opacity-60 transition-opacity duration-800 grayscale hover:grayscale-0"
                onError={() => {
                  if (!hasTriedFallback && fallbackImage && imageSrc !== fallbackImage) {
                    setHasTriedFallback(true);
                    setImageSrc(fallbackImage);
                  } else {
                    setImageSrc(undefined);
                  }
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            <div className="absolute top-0 left-0 w-full h-0.5 bg-samurai-red" />
          </div>
        </motion.div>

        <div className="md:col-span-3 space-y-4">
          {faqs.map((faq, i, arr) => (
            <motion.div 
              key={faq.id || i} 
              custom={{ index: i, total: arr.length }}
              variants={CONSTRUCTION_VARIANTS}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.15 }}
              className="bg-white/[0.02] border border-white/5 overflow-hidden group"
            >
              <button 
                onClick={() => setOpenIndex(openIndex === i ? null : i)} 
                className="w-full px-8 py-6 flex items-center justify-between text-left hover:bg-white/[0.04] transition-all duration-500"
              >
                <div className="flex items-start gap-6">
                  <div className="w-10 h-10 shrink-0 bg-samurai-ink border border-white/10 flex items-center justify-center text-samurai-red font-serif text-sm font-bold group-hover:border-samurai-red/50 transition-colors duration-500">
                    {(i + 1).toString().padStart(2, '0')}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-left transition-all duration-500">
                      <DynamicTextReveal as="span" className="font-serif font-bold text-lg text-white/80 group-hover:text-white transition-colors">
                        {faq.q}
                      </DynamicTextReveal>
                      <ChevronDown 
                        className={`text-samurai-red transition-transform duration-500 ${openIndex === i ? 'rotate-180' : ''}`} 
                        size={20} 
                      />
                    </div>
                  </div>
                </div>
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ 
                      height: 'auto', 
                      opacity: 1,
                      transition: { 
                        height: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.3, delay: 0.05 }
                      }
                    }}
                    exit={{ 
                      height: 0, 
                      opacity: 0,
                      transition: { 
                        opacity: { duration: 0.2 },
                        height: { duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }
                      }
                    }}
                    className="overflow-hidden"
                  >
                    <motion.div 
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.1 } }}
                      exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
                      className="px-8 pb-8 text-white/50 text-sm leading-relaxed font-light border-t border-white/5 pt-6 whitespace-pre-line italic"
                    >
                      <DynamicTextReveal block trigger={openIndex === i} className="text-white/50 text-sm leading-relaxed font-light whitespace-pre-line italic">
                        {faq.a}
                      </DynamicTextReveal>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    emailjs.init('-A_Cp0PelTzdPJ4DP');
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSending(true);
    setError("");

    const form = e.currentTarget;
    const serviceID = 'service_ggj8ao9';
    const templateID = 'template_6t9posh';

    const templateParams = {
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      email: (form.elements.namedItem('email') as HTMLInputElement).value,
      message: (form.elements.namedItem('message') as HTMLTextAreaElement).value,
      title: 'Nouveau message de ANDI ARMIS',
      page: window.location.href,
      date: new Date().toLocaleString('fr-FR')
    };

    emailjs.send(serviceID, templateID, templateParams)
      .then(() => {
        setIsSubmitted(true);
        setIsSending(false);
        form.reset();
        setTimeout(() => setIsSubmitted(false), 5000);
      }, (err) => {
        setIsSending(false);
        setError("Erreur lors de l'envoi. Veuillez réessayer.");
        console.error('EmailJS error:', err);
      });
  };

  return (
    <motion.section 
      id="contact"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.1 } }
      }}
    >
      <motion.div variants={STAGGER_VARIANTS} className="mb-12">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-px bg-samurai-red" />
          <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
            Un projet en tête ? Discutons-en.
          </DynamicTextReveal>
        </div>
        <DynamicTextReveal block className="text-white/40 text-sm font-light tracking-wide max-w-xl">
          Vous souhaitez intégrer de la 3D à votre site, lancer une application interactive ou produire des visuels marquants ? Écrivez-moi, je vous réponds sous 24 heures.
        </DynamicTextReveal>
      </motion.div>

      <div className="grid md:grid-cols-3 md:gap-4 lg:gap-8">
        <motion.div variants={STAGGER_VARIANTS} className="space-y-4">
          <div className="bg-white/[0.02] p-6 border border-white/5 flex items-center gap-4 group hover:border-samurai-red/30 transition-all duration-500">
            <Mail className="text-samurai-red shrink-0" size={20} />
            <DynamicTextReveal className="text-sm text-white/60 font-mono break-all">
              andrisoamoi@gmail.com
            </DynamicTextReveal>
          </div>
          <div className="bg-white/[0.02] p-6 border border-white/5 flex items-center gap-4 group hover:border-samurai-red/30 transition-all duration-500">
            <Phone className="text-samurai-red shrink-0" size={20} />
            <DynamicTextReveal className="text-sm text-white/60 font-mono">
              +261 38 16 993 29
            </DynamicTextReveal>
          </div>
          <div className="bg-white/[0.02] p-6 border border-white/5 flex items-center gap-4 group hover:border-samurai-red/30 transition-all duration-500">
            <MapPin className="text-samurai-red shrink-0" size={20} />
            <DynamicTextReveal className="text-sm text-white/60 font-mono">
              Antananarivo, Madagascar
            </DynamicTextReveal>
          </div>
        </motion.div>

        <motion.div variants={STAGGER_VARIANTS} className="md:col-span-2 bg-white/[0.02] p-8 md:p-12 border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-samurai-red/5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
          
          <form className="space-y-8 relative z-10" onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                  <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                    Nom
                  </DynamicTextReveal>
                </label>
                <input 
                  required
                  name="name"
                  type="text" 
                  className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors placeholder:text-white/10" 
                  placeholder="Votre nom ou entreprise" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                  <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                    Email
                  </DynamicTextReveal>
                </label>
                <input 
                  required
                  name="email"
                  type="email" 
                  className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors placeholder:text-white/10" 
                  placeholder="votre@email.com" 
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                  Sujet
                </DynamicTextReveal>
              </label>
              <input 
                required
                name="subject"
                type="text" 
                className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors placeholder:text-white/10" 
                placeholder="Ex : Configurateur 3D, Site Web, Animation..." 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                  Message
                </DynamicTextReveal>
              </label>
              <textarea 
                required
                name="message"
                rows={4} 
                className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors resize-none placeholder:text-white/10" 
                placeholder="Parlez-moi brièvement de votre projet, de vos objectifs et de vos délais..."
              ></textarea>
            </div>
            
            <div className="pt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <button 
                disabled={isSending}
                type="submit" 
                className="group relative px-12 py-4 bg-samurai-red text-white font-medium transition-all duration-500 overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                <span className="relative z-10 text-xs uppercase tracking-[0.3em] flex items-center gap-3">
                  {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  <DynamicTextReveal className="text-white">
                    {isSending ? 'Envoi en cours...' : 'Envoyer ma demande'}
                  </DynamicTextReveal>
                </span>
              </button>
              
              <div className="flex flex-col items-end">
                <AnimatePresence>
                  {isSubmitted && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-samurai-red text-xs font-mono uppercase tracking-widest"
                    >
                      <DynamicTextReveal className="text-samurai-red">
                        Message envoyé avec succès !
                      </DynamicTextReveal>
                    </motion.span>
                  )}
                  {error && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-red-500 text-xs font-mono uppercase tracking-widest"
                    >
                      <DynamicTextReveal className="text-red-500">
                        {error}
                      </DynamicTextReveal>
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </motion.section>
  );
}

export function Footer({ currentUser, onSignIn, onSignOut, visitorCount }: { currentUser: any, onSignIn: () => void, onSignOut: () => void, visitorCount: number }) {
  return (
    <footer className="bg-samurai-ink border-t border-white/5 py-20 px-6 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-20 bg-gradient-to-b from-samurai-red to-transparent" />
      
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center space-y-12">
        <div className="space-y-4">
          <DynamicTextReveal as="h2" className="text-4xl font-serif font-bold text-white uppercase tracking-[0.2em]">
            Andi Armis
          </DynamicTextReveal>
          <div>
            <DynamicTextReveal className="text-white/30 text-xs font-mono uppercase tracking-[0.4em]">
              L’artisanat du code et de la 3D
            </DynamicTextReveal>
          </div>
        </div>

        <div className="flex gap-8">
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Github size={20} /></a>
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Linkedin size={20} /></a>
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Facebook size={20} /></a>
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Mail size={20} /></a>
        </div>

        <div className="blade-divider w-full max-w-xs" />

        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-3 text-[10px] font-mono text-white/20 uppercase tracking-widest">
            <Eye size={12} />
            <DynamicTextReveal className="text-white/20">
              <span><span id="visitor">{visitorCount}</span> visiteurs accueillis dans le Dojo</span>
            </DynamicTextReveal>
          </div>

          {!currentUser ? (
            <button 
              onClick={onSignIn}
              className="px-8 py-3 bg-white/5 border border-white/10 text-white/60 text-[10px] font-mono uppercase tracking-widest hover:bg-samurai-red hover:border-samurai-red hover:text-white transition-all duration-500"
            >
              <DynamicTextReveal className="text-white/60 group-hover:text-white">
                Entrer dans le Dojo (Connexion)
              </DynamicTextReveal>
            </button>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-3">
                <img src={currentUser.photoURL || ''} className="w-8 h-8 rounded-full border border-samurai-red/50" alt="User" />
                <DynamicTextReveal className="text-xs text-white/60 font-mono">
                  {currentUser.displayName}
                </DynamicTextReveal>
              </div>
              <button 
                onClick={onSignOut}
                className="text-[10px] font-mono text-samurai-red uppercase tracking-widest hover:text-white transition-colors"
              >
                <DynamicTextReveal className="text-samurai-red hover:text-white">
                  Quitter le Dojo
                </DynamicTextReveal>
              </button>
            </div>
          )}
        </div>

        <div className="pt-12">
          <DynamicTextReveal className="text-[10px] font-mono text-white/10 uppercase tracking-[0.5em]">
            © 2026 Andi Iharimisa • Conçu avec rigueur et passion.
          </DynamicTextReveal>
        </div>
      </div>
    </footer>
  );
}

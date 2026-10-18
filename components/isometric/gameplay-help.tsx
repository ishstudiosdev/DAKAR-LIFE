'use client';

import { useId, useRef } from 'react';
import styles from './gameplay-help.module.css';

const explanations = {
  movement: ['Se déplacer', 'Clique ou touche le sol pour marcher, ou un bâtiment pour le rejoindre. Le bouton taxi ouvre les destinations de la ville. Les flèches tournent la caméra ; + et − règlent le zoom.', 'Entre dans les commerces et parle aux personnes sur place pour découvrir leurs services et leurs missions.'],
  money: ['Argent et progression', 'Les VCFA servent aux achats, aux repas et à tes projets. Les missions, les shifts et les défis réussis rapportent des récompenses.', 'Les XP font monter ton niveau : un niveau tous les 150 XP. Le statut reflète ta réputation ; il est distinct de ton solde. Consulte toujours le prix avant de dépenser.'],
  needs: ['Tes besoins', 'Surveille la faim, l’énergie, l’hygiène, l’humeur et le social en bas de l’écran. Touche une jauge pour voir ses effets et les actions disponibles.', 'Sous 40, tes besoins réduisent ton rendement. Sous 10 en faim ou en énergie, tu ne peux plus commencer de shift. Rentre chez toi pour manger, te reposer ou te laver. Un repas solidaire aide les joueurs qui manquent d’argent.'],
  activities: ['Missions et défis', 'Une mission prend le temps indiqué et consomme des besoins. Sa récompense arrive quand elle est terminée ; attends ensuite le délai affiché pour recommencer.', 'Les défis sont des mini-jeux : lis la consigne avant de jouer. Une activité réussie dans un lieu associé fait aussi avancer ton métier, tes liens et les objectifs compatibles de ton carnet.'],
  cap: ['Construire ton parcours', 'Choisis un métier, puis utilise « Y aller » pour rejoindre son lieu ou « Jouer le défi » pour lancer son mini-jeu. Les missions, shifts et défis réussis associés comptent pour ce métier.', 'Les rangs se débloquent à 3, 9 et 18 activités. Réclame les récompenses disponibles dans le carnet. Changer de métier conserve tes progrès. Ton carnet est sauvegardé dans ce navigateur : effacer ses données peut le supprimer.'],
  liens: ['Faire connaissance', 'Chaque métier te présente une personne du quartier. Travaille dans ses lieux et prends de ses nouvelles pour développer votre relation.', 'Les chapitres s’ouvrent à 3, 7 et 12 activités du métier. Tes choix donnent des récompenses et de la confiance différentes. Le premier chapitre permet ensuite d’ouvrir ton affaire.'],
  affaires: ['Tenir une affaire', 'Après le premier chapitre du métier, tu peux ouvrir son affaire pour 6 000 VCFA. Choisis une stratégie, puis achète les fournitures pour accepter une commande.', 'Réalise les activités du métier pour préparer la commande, puis reviens cliquer sur « Livrer la commande » pour encaisser. Les améliorations demandent de l’argent, des commandes livrées et des chapitres terminés.'],
  agenda: ['Les rendez-vous du quartier', 'Un rendez-vous fictif met des activités à l’honneur pendant trois jours. Termine cinq activités compatibles pendant cette période, puis réclame sa récompense ici.', 'Le prochain rendez-vous commence automatiquement à la date affichée. Ce compteur est lié à la période en cours : consulte les lieux proposés avant de partir.'],
  projets: ['Agir pour ton quartier', 'Choisis un projet à soutenir. Les activités compatibles le font avancer ; tu peux aussi acheter des matériaux avec tes VCFA.', 'Terminer un projet débloque une récompense et un changement visible dans le quartier. Les objectifs personnels se suivent séparément : reviens réclamer ceux que tu as accomplis.'],
  teranga: ['Recevoir et rendre visite', 'Pour organiser un attaya chez toi, possède une table et atteins 10 de confiance avec une personne du quartier. La rencontre coûte 400 VCFA et peut se faire une fois par jour.', 'Copie ton invitation et partage-la avec un ami ; colle la sienne pour visiter son intérieur enregistré. Ces invitations sont des instantanés : vous ne jouez pas ensemble en direct. Une nouvelle invitation permet de montrer une maison mise à jour.'],
} as const;
export type HelpTopic = keyof typeof explanations;

/** Native modal supplies focus containment and a top layer above the game panels. */
export function GameplayHelp({topic,onOpenChange}:{topic:HelpTopic;onOpenChange?:(open:boolean)=>void}) {
  const dialog=useRef<HTMLDialogElement>(null), trigger=useRef<HTMLButtonElement>(null), id=useId();
  const [title,...paragraphs]=explanations[topic];
  const close=()=>dialog.current?.close();
  return <>
    <button ref={trigger} type="button" className={styles.trigger} aria-label={`Aide : ${title}`} aria-haspopup="dialog" onClick={()=>{dialog.current?.showModal();onOpenChange?.(true);}}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".8" fill="currentColor" stroke="none"/></svg>
    </button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={id} onKeyDown={e=>e.stopPropagation()} onClose={()=>{onOpenChange?.(false);trigger.current?.focus();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}}}>
      <div className={styles.heading}><h2 id={id}>{title}</h2><button type="button" onClick={close} aria-label="Fermer l’aide">×</button></div>
      {paragraphs.map(text=><p key={text}>{text}</p>)}
      <button type="button" className={styles.done} onClick={close}>J’ai compris</button>
    </dialog>
  </>;
}

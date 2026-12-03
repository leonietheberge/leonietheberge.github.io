/**
 * Réglages éditoriaux des prototypes (lus par sites/tools/build-content.mjs).
 * Rien ici ne modifie les données primaires.
 */
export default {
  /** Image de couverture par projet (début du nom de fichier). Par défaut : la première. */
  covers: {
    // expositions
    'retro': '01',
    'sorties-des-rangs': '02',
    'conseil-du-statut-de-la-femme': '02',
    'pandemies': '01',
    'alcove-ecole': '01',
    'desjardins': '01',
    'chemin-du-portage': '02',
    'aquatica': '01',
    // produits
    'temple': '02',
    'brume': '01',
    'exa': '03',
    'charlie': '01',
    'aromatherapie': '04',
    'deux-tiers': '02',
    'camper': '02',
    'fiskars': '01',
    'freewalker': '03',
    'onx': '04',
    'pomodoro': '01',
    'suar': '01',
    'wallplanter': '03',
  },

  /** Projets mis de l'avant (ordre d'apparition dans les sélections). */
  featured: ['retro', 'sorties-des-rangs', 'alcove-ecole', 'temple', 'pandemies', 'brume', 'conseil-du-statut-de-la-femme', 'deux-tiers'],

  /** Ordre à année égale (sinon alphabétique). */
  order: {
    expositions: ['conseil-du-statut-de-la-femme', 'port-de-quebec', 'parc-cartier-brebeuf', 'pandemies', 'desjardins', 'chemin-du-portage'],
    produits: ['temple', 'brume', 'charlie', 'freewalker', 'camper', 'exa', 'deux-tiers', 'aromatherapie', 'fiskars', 'onx', 'pomodoro', 'suar', 'deuil'],
  },

  /**
   * Fusions. « Outside the Lines » est le titre anglais de l'exposition 2024 du
   * Musée canadien de la guerre ; la fiche (marquée « À compléter ») semble être
   * un doublon de « Sorties des rangs ». Sa photo est donc versée dans ce projet.
   * À VALIDER avec Léonie — retirer cette ligne pour réafficher la fiche séparément.
   */
  merge: { 'outside-the-lines': 'sorties-des-rangs' },

  /** Petites corrections d'affichage de légendes (FR). */
  frFix: {
    'Banc_no1': 'Banc no 1',
    'Banc_no2': 'Banc no 2',
    'Banc_no3': 'Banc no 3',
    'CHARLIE': 'Charlie',
    'Page web Simons (Version Mobile)': 'Page web Simons (version mobile)',
  },
};

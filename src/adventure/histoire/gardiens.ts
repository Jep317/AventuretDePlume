// Les gardiens de la Grande Lanterne, du plus ancien à celle d'aujourd'hui (chapitre du mystère). Le SEUL endroit où leurs
// noms s'écrivent : les portraits du terrier (prototypes/pipeline-3d/src/souterrain-monde.ts), la page des gardiens de l'album
// du Capitaine et le moteur les lisent ici. PROPOSÉ : Basile et Olga attendent le oui de Jérémie.
export interface Gardien { id: string; nom: string; espece: string }

export const GARDIENS: readonly Gardien[] = [
  { id: 'basile', nom: 'Basile', espece: 'blaireau' },
  { id: 'olga', nom: 'Olga', espece: 'oie' },
  { id: 'berenice', nom: 'Bérénice', espece: 'taupe' },
]
export const gardien = (id: string): Gardien => GARDIENS.find((g) => g.id === id)!

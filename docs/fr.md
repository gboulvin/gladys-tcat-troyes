# TCAT Troyes

Suivez le réseau de bus TCAT de Troyes (Troyes Champagne Métropole) depuis Gladys : alertes de service, véhicules en circulation et prochain passage à un arrêt. L'intégration lit les données temps réel ouvertes du réseau (GTFS-Realtime, publiées sur transport.data.gouv.fr) : pas de compte, pas de clé d'API. Elle fonctionne via le cloud, et uniquement pour le réseau de Troyes (France).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le magasin des intégrations externes.
2. Cherchez **TCAT Troyes** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

- **Identifiant d'arrêt** (facultatif) : le `stop_id` GTFS de l'arrêt dont vous voulez le prochain passage. Il se trouve dans le fichier `stops.txt` des données GTFS du TCAT. Laissez vide pour ignorer le prochain passage.
- **Intervalle de rafraîchissement** : fréquence de lecture des flux (60 s minimum, 300 s par défaut).

Le bouton **Tester les flux TCAT** vérifie que les données sont lisibles.

## Utilisation

Créez l'appareil **TCAT Troyes** depuis l'onglet de découverte. Il porte deux valeurs : **Alertes actives** (nombre d'alertes de service en cours) et **Prochain passage** (minutes, seulement avec un identifiant d'arrêt). Vous pouvez les afficher en graphique et les utiliser dans des scènes.

## Scènes et tableaux de bord

- **Déclencheur « Nouvelle alerte TCAT »** : se déclenche une fois pour chaque nouvelle alerte, jamais pour celles déjà en cours au démarrage de l'intégration. Filtre par effet (déviation, service interrompu...). Variables : effet, lignes, titre, description.
- **Action « Actualiser le réseau TCAT »** : lit les flux maintenant et renvoie le nombre d'alertes, le nombre de véhicules et les minutes avant le prochain passage (-1 si aucun).
- **Widget « Réseau TCAT »** : alertes, prochain passage, véhicules en service, dernière alerte et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-tcat-troyes/issues). Données : TCAT / Troyes Champagne Métropole, licence ODbL.

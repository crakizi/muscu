import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { demarrerCarte } from '@/data/carte-run';
import { demarrerWidgets } from '@/data/widgets-run';
import { useTokens } from '@/theme';

SplashScreen.preventAutoHideAsync();
demarrerCarte(); // carte de la séance sur l'écran verrouillé (iPhone seulement) : dès le démarrage, même si iOS rouvre l'app sans l'afficher
demarrerWidgets(); // les 8 widgets (iPhone seulement)

// Étape 1 de la migration : une seule page, qui affiche l'app actuelle (voir src/app/index.tsx).
// Les écrans refaits en natif (Séance, Nutrition…) arriveront ici, un par un.
export default function RootLayout() {
  const t = useTokens('commun'), tm = useTokens('muscu'); // tm : fond de la fenêtre « Terminer » (sinon une bande grise sous son contenu)
  // GestureHandlerRootView : glisser une série à gauche → « Retirer » (séance inspiré d'une autre appli, 06/12)
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.page } }}>
        {/* la présentation (fenêtre, plein écran) se déclare ici : depuis l'écran lui-même, iOS l'ignore */}
        <Stack.Screen name="ajout" options={{ presentation: 'modal', headerShown: true, title: 'Ajouter' }} />
        {/* Android : fenêtre « transparente », pour la même raison que « fin-seance » plus bas (la page du dessous doit rester attachée) */}
        <Stack.Screen name="scanner" options={Platform.OS === 'android'
          ? { presentation: 'transparentModal', animation: 'slide_from_bottom', headerShown: false }
          : { presentation: 'fullScreenModal', headerShown: false }} />
        {/* fiche exercice de la séance : feuille du bas (moitié d'écran, puis plein écran en tirant) */}
        <Stack.Screen name="exercice" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: [0.62, 1], sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
        {/* explication des calories de la séance : même feuille du bas */}
        <Stack.Screen name="calories" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: [0.62, 1], sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
        {/* aperçu d'une séance (exercices, sans la commencer) : même feuille du bas ; la fiche d'un exercice s'ouvre par-dessus */}
        <Stack.Screen name="apercu" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: [0.62, 1], sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
        {/* « Ajouter un exercice » (recherche, Muscle, matériel) : fenêtre iOS, comme « Ajouter » de Nutrition
            (en feuille du bas, iOS accroche la première liste qui défile : la ligne des pastilles sautait en haut) */}
        <Stack.Screen name="ajout-exercice" options={{ presentation: 'modal', headerShown: false }} />
        {/* « Modifier la séance » (livraison 4, maquette B) : liste ≡ − + OK, fenêtre iOS */}
        <Stack.Screen name="modifier-seance" options={{ presentation: 'modal', headerShown: false }} />
        {/* « Terminer la séance ? » (livraison 5, option B) : feuille à la hauteur de son contenu */}
        <Stack.Screen name="terminer" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24, contentStyle: { backgroundColor: tm.page } }} />
        <Stack.Screen name="seance-oubliee" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24, contentStyle: { backgroundColor: tm.page } }} />
        {/* « Changer la date » de la séance et « Noter une séance passée » (17/12) : feuille à la hauteur de son contenu */}
        <Stack.Screen name="jour-seance" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24, contentStyle: { backgroundColor: tm.page } }} />
        {/* exercice perso : créer (« Créer + ») ou modifier (depuis sa fiche), fenêtre iOS */}
        <Stack.Screen name="exercice-perso" options={{ presentation: 'modal', headerShown: false }} />
        {/* « Records du jour » après « Terminer » (06/12) : avant → après, 🥇 / 🥈 */}
        <Stack.Screen name="records-jour" options={{ presentation: 'modal', headerShown: false }} />
        {/* « Bien joué ! » et cartes à partager (24/12) : plein écran ; on en sort par « Terminé » ou « ‹ Retour » */}
        {/* Android : un écran plein détache la page du dessous, et ses réponses n'arrivent plus (elles attendent son retour).
            Fenêtre « transparente » : la page reste attachée, le bilan la couvre en entier. iPhone : inchangé. */}
        <Stack.Screen name="fin-seance" options={Platform.OS === 'android'
          ? { presentation: 'transparentModal', animation: 'slide_from_bottom', headerShown: false, gestureEnabled: false }
          : { presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="partager" options={Platform.OS === 'android'
          ? { presentation: 'transparentModal', animation: 'slide_from_bottom', headerShown: false }
          : { presentation: 'fullScreenModal', headerShown: false }} />
        {/* « Remplacer » (C6, 09/12) : fenêtre iOS comme « Ajouter un exercice » (10/12 : en feuille du bas à deux hauteurs, elle devenait
            blanche et restait bloquée dès que le clavier de « Chercher » s'ouvrait ; gardé en grand, choix de Vuthy du 10/12) ; « Ne plus me le proposer » (C7) : feuille à la hauteur de son contenu */}
        <Stack.Screen name="remplacer" options={{ presentation: 'modal', headerShown: false }} />
        {/* Profil › Profil nutrition (lot L3, 18/12) : fenêtre iOS, comme « Ajouter » */}
        <Stack.Screen name="profil-nutrition" options={{ presentation: 'modal', headerShown: true, title: 'Profil nutrition' }} />
        {/* Journal (lot L5, 18/12) : « Type du jour » et « Copier un jour » en feuilles à la hauteur de leur contenu (sans clavier) */}
        <Stack.Screen name="type-jour" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
        <Stack.Screen name="copier-jour" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
        <Stack.Screen name="huile" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
        {/* voix du coach proposée une fois à la fin d'une séance (19/12) : feuille à la hauteur de son contenu */}
        <Stack.Screen name="voix" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24, contentStyle: { backgroundColor: tm.page } }} />
        {/* « Type de série » (décision Séance 8 du 18/12) : en touchant le numéro d'une série ; 11 types + actions, donc deux hauteurs et défilement */}
        <Stack.Screen name="type-serie" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, sheetCornerRadius: 24, contentStyle: { backgroundColor: tm.page } }} />
        <Stack.Screen name="masquer" options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24 }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

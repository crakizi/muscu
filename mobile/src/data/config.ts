// Configuration publique de Supabase (même projet que l'app web, voir dev/pwa_config.json).
// La clé « anon » est publique par conception : la sécurité vient des règles RLS (chacun ne lit que ses lignes).
export const SUPABASE_URL = "https://eicwzeupcccweewzorqh.supabase.co";
export const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpY3d6ZXVwY2Njd2Vld3pvcnFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5NDUyNTIsImV4cCI6MjExMDUyMTI1Mn0.7XVI5QM_8nJ0UjwqJ043HyMdNshlfuT1uDzhsctiJY4";
// App web actuelle, affichée dans l'app iPhone tant que les écrans ne sont pas refaits en natif.
// Pour tester au simulateur une version pas encore publiée : EXPO_PUBLIC_WEB_URL=http://localhost:…/ au lancement d'Expo (jamais dans le dépôt).
export const WEB_APP_URL = process.env.EXPO_PUBLIC_WEB_URL || "https://crakizi.github.io/muscu/";

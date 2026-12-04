import "server-only";
import { createClient } from "@/src/supabase/server";

/**
 * La table existe-t-elle dans la base ? Sert à afficher « migration à
 * exécuter » plutôt qu'un échec muet quand une nouvelle fonction de l'admin
 * est en ligne avant son fichier SQL.
 *
 * Deux façons pour l'API Supabase de dire « table inconnue » : une erreur
 * (PGRST205, 42P01) sur les versions récentes, ou un 404 sans corps sur les
 * anciennes, que le client transforme en « ni erreur ni données ».
 */
export async function tableAbsente(table: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).select("id").limit(1);
  if (error) {
    return (
      error.code === "PGRST205" ||
      error.code === "42P01" ||
      /does not exist|schema cache/i.test(error.message ?? "")
    );
  }
  return data === null;
}

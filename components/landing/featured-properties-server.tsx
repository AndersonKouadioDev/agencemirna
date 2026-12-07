import { getAllBiens } from "@/src/actions/bien.actions";
import { getAvisPublies } from "@/src/actions/avis";
import FeaturedProperties, { type NoteBien } from "./featured-properties";

/**
 * Charge les neuf biens les plus récents et, pour chacun, la moyenne de ses
 * avis publiés. Les notes affichées sont donc celles des clients : un bien
 * sans avis publié n'en montre pas.
 */
export default async function FeaturedPropertiesServer() {
  const all = await getAllBiens();
  const biens = (all ?? []).slice(0, 9);

  const notes: Record<string, NoteBien> = {};
  await Promise.all(
    biens.map(async (bien) => {
      const avis = await getAvisPublies(bien.id);
      if (avis.length === 0) return;
      notes[bien.id] = {
        moyenne: avis.reduce((somme, a) => somme + a.note, 0) / avis.length,
        nombre: avis.length,
      };
    }),
  );

  return <FeaturedProperties biens={biens} notes={notes} />;
}

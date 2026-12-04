import { getActiveFaqs } from "@/src/actions/public";
import { avecPartage } from "@/src/lib/seo";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/seo/structured-data";

export const metadata = avecPartage({
  title: "FAQ",
  alternates: { canonical: "/faq" },
  description:
    "Réponses aux questions fréquentes sur la location meublée, la vente, la gestion locative et les services de l'Agence Mirna à Abidjan.",
});

export default async function FAQPage() {
  const faqs = await getActiveFaqs();

  return (
    <div className="bg-[#FAF5EE] min-h-screen pt-40 sm:pt-48 pb-20">
      <BreadcrumbJsonLd
        items={[
          { name: "Accueil", url: "/" },
          { name: "Questions fréquentes", url: "/faq" },
        ]}
      />
      <FaqJsonLd
        questions={faqs.map((f) => ({ question: f.question, reponse: f.answer }))}
      />
      <div className="container mx-auto max-w-4xl px-6">
        <h1 className="text-4xl font-bold font-agate text-secondary mb-8 text-center">Questions Fréquentes</h1>
        
        <div className="space-y-6">
          {faqs.length === 0 ? (
            <p className="text-center text-stone-500">Aucune question fréquente disponible pour le moment.</p>
          ) : (
            faqs.map((faq) => (
              <div key={faq.id} className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200">
                <h2 className="text-lg font-bold text-secondary mb-2">{faq.question}</h2>
                <p className="text-stone-600 whitespace-pre-wrap">{faq.answer}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

-- ============================================================================
-- 0031 — États des lieux : photo de la pièce d'identité du locataire
-- ============================================================================
--
-- Facultatif : recto et verso, pris pendant la saisie (étape Parties).
-- Les photos vont dans le même bucket privé que les autres
-- (`etats-des-lieux`) ; ces colonnes n'en gardent que le chemin.
--
-- Elles ne figurent pas dans le PDF envoyé par e-mail : on les consulte
-- seulement dans l'admin, par des liens signés à durée limitée.
--
-- À exécuter dans Supabase → SQL Editor AVANT de mettre le code en ligne
-- (l'admin lit et enregistre ces colonnes). Idempotente.
-- ============================================================================

ALTER TABLE public.etats_des_lieux
  ADD COLUMN IF NOT EXISTS piece_identite_recto text,
  ADD COLUMN IF NOT EXISTS piece_identite_verso text;

"use client";

import * as React from "react";
import { Calendar, DateField, DatePicker, FieldError, Label } from "@heroui/react";
import { parseDate, type CalendarDate } from "@internationalized/date";

/**
 * Champ de date HeroUI (saisie au clavier et calendrier). La valeur reste une
 * chaîne « AAAA-MM-JJ », comme en base. Variante « secondary » : le champ est
 * posé sur une carte blanche.
 */
export function ChampDate({
  libelle,
  valeur,
  onChange,
  requis = false,
  invalide = false,
}: {
  libelle: string;
  valeur: string;
  onChange: (v: string) => void;
  requis?: boolean;
  /** Affiche l'erreur « champ obligatoire » (après une tentative de passer). */
  invalide?: boolean;
}) {
  const date = React.useMemo<CalendarDate | null>(() => {
    try {
      return valeur ? parseDate(valeur) : null;
    } catch {
      return null;
    }
  }, [valeur]);

  return (
    <DatePicker
      value={date}
      onChange={(d) => onChange(d ? d.toString() : "")}
      isRequired={requis}
      isInvalid={invalide}
      className="flex w-full flex-col gap-1"
    >
      <Label>{libelle}</Label>
      <DateField.Group variant="secondary" fullWidth className="h-11">
        <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
        <DateField.Suffix>
          <DatePicker.Trigger aria-label="Ouvrir le calendrier">
            <DatePicker.TriggerIndicator />
          </DatePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      <FieldError>Indiquez la date.</FieldError>
      <DatePicker.Popover>
        <Calendar aria-label={libelle} firstDayOfWeek="mon">
          <Calendar.Header>
            <Calendar.NavButton slot="previous" />
            <Calendar.Heading />
            <Calendar.NavButton slot="next" />
          </Calendar.Header>
          <Calendar.Grid>
            <Calendar.GridHeader>
              {(jour) => <Calendar.HeaderCell>{jour}</Calendar.HeaderCell>}
            </Calendar.GridHeader>
            <Calendar.GridBody>{(d) => <Calendar.Cell date={d} />}</Calendar.GridBody>
          </Calendar.Grid>
        </Calendar>
      </DatePicker.Popover>
    </DatePicker>
  );
}

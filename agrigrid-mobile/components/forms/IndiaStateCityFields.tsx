import { useMemo } from "react";
import { SelectField } from "@/components/forms/SelectField";
import {
  SearchSelectSheet,
  type SearchSelectOption,
  useSearchSelectSheetRef,
} from "@/components/forms/SearchSelectSheet";
import { listIndianCities, listIndianStates } from "@/lib/india-locations";
import { useCopy } from "@/hooks/useCopy";

export type IndiaLocationValue = {
  stateIso: string;
  stateName: string;
  cityName: string;
};

type IndiaStateCityFieldsProps = {
  value: IndiaLocationValue;
  onChange: (next: IndiaLocationValue) => void;
  errors?: { state?: string; city?: string };
};

export function IndiaStateCityFields({ value, onChange, errors }: IndiaStateCityFieldsProps) {
  const copy = useCopy();
  const stateSheetRef = useSearchSelectSheetRef();
  const citySheetRef = useSearchSelectSheetRef();

  const stateOptions: SearchSelectOption[] = useMemo(
    () => listIndianStates().map((s) => ({ id: s.isoCode, label: s.name })),
    [],
  );

  const cityOptions: SearchSelectOption[] = useMemo(() => {
    if (!value.stateIso) return [];
    return listIndianCities(value.stateIso).map((c) => ({
      id: `${value.stateIso}:${c.name}`,
      label: c.name,
    }));
  }, [value.stateIso]);

  const openState = () => stateSheetRef.current?.present();
  const openCity = () => {
    if (!value.stateIso) return;
    citySheetRef.current?.present();
  };

  return (
    <>
      <SelectField
        label={copy("stateLabel")}
        value={value.stateName}
        placeholder={copy("statePlaceholder")}
        error={errors?.state}
        onPress={openState}
      />
      <SelectField
        className="mt-4"
        label={copy("cityLabel")}
        value={value.cityName}
        placeholder={copy("cityPlaceholder")}
        error={errors?.city}
        disabled={!value.stateIso}
        onPress={openCity}
      />

      <SearchSelectSheet
        sheetRef={stateSheetRef}
        title={copy("stateLabel")}
        searchPlaceholder={copy("searchState")}
        options={stateOptions}
        selectedId={value.stateIso || undefined}
        onSelect={(option) => {
          onChange({
            stateIso: option.id,
            stateName: option.label,
            cityName: "",
          });
        }}
      />

      <SearchSelectSheet
        sheetRef={citySheetRef}
        title={copy("cityLabel")}
        searchPlaceholder={copy("searchCity")}
        options={cityOptions}
        selectedId={
          value.cityName && value.stateIso
            ? `${value.stateIso}:${value.cityName}`
            : undefined
        }
        onSelect={(option) => {
          onChange({
            ...value,
            cityName: option.label,
          });
        }}
      />
    </>
  );
}
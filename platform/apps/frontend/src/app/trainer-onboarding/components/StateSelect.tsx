import type { StateOption } from "@trainerr/types";
import { useCountryStates, useStates } from "@/api/trainer-onboarding/location.queries";
import { OptionSelect } from "./OptionSelect";

interface StateSelectProps {
  id: string;
  // Given (even null) = the states of that country, disabled until one is picked.
  // Omitted = every state (Basic information has no country field).
  countryId?: number | null;
  value: StateOption | null;
  onChange: (state: StateOption | null) => void;
  onBlur?: () => void;
  invalid?: boolean;
  disabled?: boolean;
}

// States (GET /trainer-onboarding/profile-details/states, or a country's states).
export function StateSelect({ countryId, ...props }: StateSelectProps) {
  return countryId === undefined ? <AllStates {...props} /> : <CountryStates countryId={countryId} {...props} />;
}

function AllStates(props: Omit<StateSelectProps, "countryId">) {
  const { data = [], isPending, isError } = useStates();
  return <OptionSelect {...props} options={data} placeholder="Select your state" loading={isPending} error={isError} />;
}

function CountryStates({ countryId, ...props }: Omit<StateSelectProps, "countryId"> & { countryId: number | null }) {
  const { data = [], isFetching, isError } = useCountryStates(countryId);
  return (
    <OptionSelect
      {...props}
      options={data}
      placeholder={countryId === null ? "Select the country first" : "Select the state"}
      loading={isFetching}
      error={isError}
      disabled={props.disabled || countryId === null}
    />
  );
}

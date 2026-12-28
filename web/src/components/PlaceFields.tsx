import { useState } from 'react';
import { api } from '../api/client';
import { type FieldErrors, toApiError } from '../api/errors';
import { Button } from './Button';
import { TextField } from './fields';

export interface PlaceValues {
  address: string;
  latitude: string;
  longitude: string;
}

/** Address with coordinates found by lookup, the device's location, or typing. */
export function PlaceFields({
  values,
  errors,
  onChange,
}: {
  values: PlaceValues;
  errors: FieldErrors;
  onChange: (field: keyof PlaceValues, value: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string>();

  const place = (latitude: number, longitude: number) => {
    onChange('latitude', latitude.toFixed(6));
    onChange('longitude', longitude.toFixed(6));
  };

  const lookUp = async () => {
    setBusy(true);
    setNote(undefined);
    try {
      const found = await api.get('/geocode', { query: { address: values.address } });
      place(found.latitude, found.longitude);
      setNote(`Found: ${found.formattedAddress}`);
    } catch (error) {
      setNote(toApiError(error).message);
    } finally {
      setBusy(false);
    }
  };

  const locate = () => {
    setBusy(true);
    setNote(undefined);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        place(coords.latitude, coords.longitude);
        setNote('Using your current location. Only correct if you are at the premises now.');
        setBusy(false);
      },
      () => {
        setNote('Your location is not available. Enter the coordinates instead.');
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  return (
    <fieldset className="space-y-4">
      <TextField
        label="Address"
        value={values.address}
        onChange={(value) => onChange('address', value)}
        error={errors.address}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          small
          variant="secondary"
          busy={busy}
          disabled={values.address.trim().length < 3}
          onClick={() => void lookUp()}
        >
          Find coordinates from address
        </Button>
        <Button small variant="secondary" disabled={busy} onClick={locate}>
          Use my current location
        </Button>
      </div>
      <p role="status" className="text-sm text-muted">
        {note}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Latitude"
          inputMode="decimal"
          value={values.latitude}
          onChange={(value) => onChange('latitude', value)}
          error={errors.latitude}
        />
        <TextField
          label="Longitude"
          inputMode="decimal"
          value={values.longitude}
          onChange={(value) => onChange('longitude', value)}
          error={errors.longitude}
        />
      </div>
    </fieldset>
  );
}

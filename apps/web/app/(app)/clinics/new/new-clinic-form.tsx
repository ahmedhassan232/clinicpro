'use client';

import { useFormState } from 'react-dom';
import { createClinicAction } from '@/app/actions/clinics';
import { SubmitButton } from '@/components/submit-button';
import { Card } from '@/components/ui';

export function NewClinicForm({ locale }: { locale: 'ar' | 'en' }) {
  const [state, action] = useFormState(createClinicAction, {});
  const ar = locale === 'ar';
  return (
    <Card>
      <form action={action} className="space-y-4" noValidate>
        {state.error ? (
          <div className="alert-error" role="alert">
            {state.error}
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">
              {ar ? 'اسم العيادة / المركز' : 'Clinic / center name'}
            </label>
            <input id="name" name="name" required minLength={3} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              {ar ? 'هاتف العيادة' : 'Clinic phone'}
            </label>
            <input id="phone" name="phone" dir="ltr" placeholder="0223456789" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="city">
              {ar ? 'المدينة' : 'City'}
            </label>
            <input id="city" name="city" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="governorate">
              {ar ? 'كود المحافظة' : 'Governorate code'}
            </label>
            <input id="governorate" name="governorate" dir="ltr" placeholder="CAIRO" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="address">
              {ar ? 'العنوان' : 'Address'}
            </label>
            <input id="address" name="address" className="input" />
          </div>
        </div>
        <SubmitButton label={ar ? 'إنشاء العيادة' : 'Create clinic'} />
      </form>
    </Card>
  );
}

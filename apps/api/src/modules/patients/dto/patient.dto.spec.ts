import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { CreatePatientDto, UpdatePatientDto } from './patient.dto';

describe('Patient DTOs', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  });

  it('accepts full patient creation payload including nationalId and notes', async () => {
    const payload = {
      fullName: 'أحمد حسن',
      phone: '01064875086',
      gender: 'MALE',
      dateOfBirth: '2004-02-23',
      email: 'ghghghb0800@gmail.com',
      nationalId: '30411232201236',
      address: 'EG',
      notes: 'ملاحظة تجريبية',
    };

    const result = await pipe.transform(payload, { type: 'body', metatype: CreatePatientDto });
    expect(result).toMatchObject(payload);
  });

  it('accepts nationalId and notes in UpdatePatientDto', async () => {
    const payload = {
      nationalId: '30411232201236',
      notes: 'تحديث ملاحظات',
    };

    const result = await pipe.transform(payload, { type: 'body', metatype: UpdatePatientDto });
    expect(result).toMatchObject(payload);
  });
});

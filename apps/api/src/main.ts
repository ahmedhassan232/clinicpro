import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, setupSwagger } from './bootstrap';
import { loadConfig } from '@clinicpro/config';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = new Logger('Bootstrap');

  configureApp(app, config);
  setupSwagger(app);

  await app.listen(config.APP_PORT, '0.0.0.0');
  logger.log(`ClinicPro API listening on http://0.0.0.0:${config.APP_PORT}/api/v1`);
  logger.log(`Swagger docs: http://0.0.0.0:${config.APP_PORT}/api/docs`);
}

void bootstrap();

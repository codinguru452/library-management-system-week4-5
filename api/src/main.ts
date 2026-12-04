import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Validates every request body against its DTO class.
  // whitelist + forbidNonWhitelisted: unknown fields (for example a client-supplied
  // fineAmount or userId) are rejected with HTTP 400 instead of being trusted.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS_ORIGIN can hold one or more comma-separated origins, e.g. http://localhost:5173
  const origins = process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim());
  app.enableCors({ origin: origins && origins.length > 0 ? origins : true });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();

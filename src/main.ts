import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { // NestFactory.create is a function that creates a Nest application instance
    instrument: ObserveInstrument,
  });
  await app.listen(process.env.PORT ?? 3000); // await app.listen is a function that starts the application
}
void bootstrap();

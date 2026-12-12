import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule); // create a Nest application instance

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // remove properties from the request body that are not in the DTO
      forbidNonWhitelisted: true, // throw an error if a property that is not in the DTO is sent
      transform: true, // transfrom the request body to the instance of the DTO
    }),
  );

  await app.listen(process.env.PORT ?? 3000); // await app.listen is a function that starts the application
}
void bootstrap();

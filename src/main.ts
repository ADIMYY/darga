import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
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

  // CORS_ORIGIN in .env: "https://app.example.com" or "*" while developing.
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? true,
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Darga API')
    .setDescription(
      'Multi-tenant student evaluation API: attendance, grades, monthly PDF reports.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build()

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3000); // await app.listen is a function that starts the application
}

void bootstrap();
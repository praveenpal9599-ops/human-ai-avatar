import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { AppValidationPipe } from './common/pipes/validation.pipe';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  const app =
    await NestFactory.create<NestExpressApplication>(
      AppModule,
    );

  // Global API prefix
  app.setGlobalPrefix('api');

  app.useStaticAssets(
    join(process.cwd(), 'uploads'),
    {
      prefix: '/api/uploads',
    },
  );

  // Global validation
  app.useGlobalPipes(new AppValidationPipe());

  // Global exception handling
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global response formatting
  app.useGlobalInterceptors(new ResponseInterceptor());

  // Enable CORS for React frontend
  app.enableCors({
    origin: true,
    credentials: true,
  });

  const port = process.env.PORT ?? 3000;

  await app.listen(port);

  console.log(`Backend running on http://localhost:${port}/api`);
}

bootstrap();
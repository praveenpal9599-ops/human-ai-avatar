import {
  ArgumentMetadata,
  Injectable,
  PipeTransform,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

@Injectable()
export class AppValidationPipe
  extends ValidationPipe
  implements PipeTransform
{
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      exceptionFactory: (errors: ValidationError[]) => {
        return errors;
      },
    });
  }

  transform(value: unknown, metadata: ArgumentMetadata) {
    return super.transform(value, metadata);
  }
}
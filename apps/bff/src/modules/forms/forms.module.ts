import { Module } from '@nestjs/common';
import { FormsController } from './forms.controller';
import { SchemaTrimService } from './schema-trim.service';

@Module({
  controllers: [FormsController],
  providers: [SchemaTrimService],
})
export class FormsModule {}

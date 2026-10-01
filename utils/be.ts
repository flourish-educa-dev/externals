import * as fs from 'fs'
import { join } from 'path'
import general, { typeValidations } from "./general";


export class HTTPException extends Error {
  status: number;
  invalids?: Record<string, any>;

  constructor(status?: number, message?: string, invalids?: Record<string, any>) {
    super(message ?? "Internal Server Error!");
    this.status = status ?? 500;
    this.invalids = invalids;
  }
}



type ValidatedResult<TValidations extends Record<string, typeValidations>> = { [K in keyof TValidations]: any };

const be = {
  ...general,
  writeFile(blob: Buffer, destination: string) {
    destination = `storage/${destination}`.replace(/(\/)\//, "/").replace(/^\//, '')
    let dirs = destination.split('/').slice(0, -1)
    if (!fs.existsSync(join(process.cwd(), dirs.join('/')))) {
      let newDir = process.cwd()
      for (const newFolder of dirs) {
        newDir = join(newDir, newFolder)
        if (!fs.existsSync(newDir)) fs.mkdirSync(newDir)
      }
    }
    return fs.writeFileSync(destination, blob);
  },

  readFile(path: string, options?: { encoding?: BufferEncoding }) {
    return fs.readFileSync(path, options);
  },

  checkExistFile(path: string) {
    return fs.existsSync(path);
  },

  validateRequest<TValidations extends Record<string, typeValidations>>(values: any, validations: TValidations): ValidatedResult<TValidations> {
    const invalidFields = general.validator(values, validations, true);
    if (Object.keys(invalidFields).length) {
      this.abort(422, '', invalidFields);
      return {} as ValidatedResult<TValidations>;
    }
    const validated: Record<string, any> = {};
    for (const fieldName in validations) {
      if (Object.hasOwn(values, fieldName)) validated[fieldName] = values[fieldName];
    }
    return validated as ValidatedResult<TValidations>;
  },

  abort(statusCode: number, message?: string, invalids?: Record<string, any>) {
    if (!message) message = (general.errorMessages as any)[statusCode] ?? 'Server error!';
    throw new HTTPException(statusCode, message, invalids);
  }
}



export default be;
// Switch strategy from join to where in
import knex, { Knex } from "knex"
import { HTTPException } from "./be"
import { dbConfig } from "@/knexfile.mjs";



/**
 * 1. TYPE DEFINITIONS
 */
declare module "knex" {
  namespace Knex {
    interface QueryBuilder<TRecord, TResult> {
      // _relations?: any[];
      // _mapHook?: (data: any) => any;
      // _customOn?: { column1: string; operator: string; column2: string };
      // _appendOrderBy?: { column: string; direction: string }[];

      // Relasi & Hydration
      on(column1: string, operator: string, column2?: string): this;
      map<T = any>(fn: (item: T) => any): this;
      hydrate<T = any>(data: T): Promise<T>;

      hasMany(name: string, hook: (qb: Knex.QueryBuilder<any, any>) => void): this;
      hasOne(name: string, hook: (qb: Knex.QueryBuilder<any, any>) => void): this;
      belongsTo(name: string, hook: (qb: Knex.QueryBuilder<any, any>) => void): this;
      lazyHasMany(name: string, hook: (qb: Knex.QueryBuilder<any, any>) => void): this;
      lazyHasOne(name: string, hook: (qb: Knex.QueryBuilder<any, any>) => void): this;
      lazyBelongsTo(name: string, hook: (qb: Knex.QueryBuilder<any, any>) => void): this;

      // Helpers
      firstOrFail<T = Record<string, any>>(): Promise<T & {
        update(data: Record<string, any>): Promise<T>;
        delete(): Promise<number>;
      }>;
      paginate<T = any[]>(params: Record<string, any>, options?: { searchableCols?: any[]; dateCols?: string[]; }): Promise<{
        data: T;
        paginate: { total: number; per_page: number; page: number; last_page: number; };
      }>;

      // Replace
      create<T = any>(data: Record<string, any>): Promise<T>;
      appendOrderBy(column: string, direction?: "ASC" | "DESC" | "asc" | "desc"): this;
    }
  }
}



/**
 * 2. CORE LOGIC UTILITIES
 */
function singularize(tableName: string): string {
  let name = tableName.toLowerCase();
  if (name.endsWith('ies')) return name.slice(0, -3) + 'y';
  if (name.endsWith('s')) return name.slice(0, -1);
  return name;
}

function applyFilters(qb: any, filters: any[], dateCols?: string[], isOr = false) {
  if (!filters.length) return;
  if (Array.isArray(filters[0])) {
    qb.where((subQb: any) => {
      filters.forEach((filter, indexFilter) => {
        if (!Array.isArray(filter)) return;
        const prevFilterItem = filters[indexFilter - 1] ?? "";
        applyFilters(subQb, filter, dateCols, typeof prevFilterItem === "string" && String(prevFilterItem).toUpperCase() === "OR");
      });
    });
  } else {
    const [col, operator, value] = filters;
    if (dateCols?.includes(col)) {
      const date = new Date(value);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));
      qb[isOr ? "orWhere" : "where"]((subQb: any) => subQb.where(col, ">=", dayStart).andWhere(col, "<=", dayEnd));
    } else {
      const op = String(operator).toUpperCase();
      if (op === "IN") {
        const vals = Array.isArray(value) ? value : String(value)?.split(',');
        if (vals.length) qb[isOr ? "orWhereIn" : "whereIn"](col, vals)
      } else if (op === "NOT IN") {
        const vals = Array.isArray(value) ? value : String(value)?.split(',');
        if (vals.length) qb[isOr ? "orWhereNotIn" : "whereNotIn"](col, vals);
      }
      else qb[isOr ? "orWhere" : "where"](col, operator, value);
    }
  }
}

async function processHydration(qb: any, data: any[], type: 'eager' | 'lazy') {
  const allRelations = qb._relations || [];
  const relations = allRelations.filter((r: any) => r.type === type);
  if (relations.length === 0 || data.length === 0) return;

  const parentTable = qb._single?.table;
  const dbInstance = qb.client;

  for (const rel of relations) {
    const childQuery = dbInstance.queryBuilder();

    // 1. Jalankan hook untuk mendapatkan tabel dan custom on
    rel.hook(childQuery);

    const childTable = childQuery._single?.table;
    if (!childTable) throw new Error(`[Relation Error] Relasi "${rel.name}" perlu .from()`);

    // 2. Tentukan Foreign Key & Local Key
    let customOn = (childQuery as any)._customOn;
    if (!customOn) {
      if (rel.relationType === 'belongsTo') {
        // BelongsTo: Child.id = Parent.rel_id
        customOn = { column1: 'id', operator: '=', column2: `${singularize(rel.name)}_id` };
      } else {
        // HasMany/HasOne: Child.parent_id = Parent.id
        const defaultFK = parentTable ? `${singularize(parentTable)}_id` : 'parent_id';
        customOn = { column1: defaultFK, operator: '=', column2: 'id' };
      }
    }

    // Nama kolom mentah (tanpa alias tabel karena kita pakai WHERE IN)
    const childKey = customOn.column1.split('.').pop()!;
    const parentKey = customOn.column2.split('.').pop()!;

    // 3. Ambil semua nilai key unik dari data parent yang ada
    const parentIds = Array.from(new Set(data.map(item => item[parentKey]).filter(id => id !== null && id !== undefined)));

    if (parentIds.length === 0) {
      data.forEach(item => { item[rel.name] = (rel.relationType === 'hasMany') ? [] : null; });
      continue;
    }

    // 4. Ambil data child menggunakan WHERE IN
    // Kita clone childQuery agar tidak merusak filter yang mungkin ada di hook
    const relatedDataRaw = await childQuery.clone().whereIn(childKey, parentIds);

    // 5. Rekursi: Jika data child memiliki relasi lagi, proses dulu
    const relatedData = await childQuery.hydrate(relatedDataRaw);

    // 6. Grouping data child berdasarkan key-nya
    const grouped = relatedData.reduce((acc: any, child: any) => {
      const key = child[childKey];
      if (!acc[key]) acc[key] = [];
      acc[key].push(child);
      return acc;
    }, {});

    // 7. Tempelkan hasil ke parent
    data.forEach((item: any) => {
      const results = grouped[item[parentKey]] || [];
      if (rel.relationType === 'hasOne' || rel.relationType === 'belongsTo') {
        item[rel.name] = results[0] || null;
      } else {
        item[rel.name] = results;
      }
    });
  }
}



/**
 * 3. METHOD ATTACHMENT (Instance-Level Injection)
 */
function attachMethodsToInstance(instance: Knex) {
  // Ambil prototype dari instance ini secara spesifik
  const qbProto = Object.getPrototypeOf(instance.queryBuilder());

  if (!qbProto.hasMany) {
    qbProto.on = function (c1: string, op: string, c2?: string) {
    this._customOn = c2 === undefined ? { column1: c1, operator: '=', column2: op } : { column1: c1, operator: op, column2: c2 };
    return this;
  };

  qbProto.map = function (fn: Function) { this._mapHook = fn; return this; };

  qbProto.appendOrderBy = function (column: string, direction: string = "ASC") {
    if (!this._appendOrderBy) this._appendOrderBy = [];
    this._appendOrderBy.push({ column, direction });
    return this;
  };

  const addRel = (qb: any, name: string, hook: Function, type: string, relType: string) => {
    if (!qb._relations) qb._relations = [];
    qb._relations.push({ name, hook, type, relationType: relType });
  };

  qbProto.hasMany = function (n: string, h: Function) { addRel(this, n, h, 'eager', 'hasMany'); return this; };
  qbProto.hasOne = function (n: string, h: Function) { addRel(this, n, h, 'eager', 'hasOne'); return this; };
  qbProto.belongsTo = function (n: string, h: Function) { addRel(this, n, h, 'eager', 'belongsTo'); return this; };
  qbProto.lazyHasMany = function (n: string, h: Function) { addRel(this, n, h, 'lazy', 'hasMany'); return this; };
  qbProto.lazyHasOne = function (n: string, h: Function) { addRel(this, n, h, 'lazy', 'hasOne'); return this; };
  qbProto.lazyBelongsTo = function (n: string, h: Function) { addRel(this, n, h, 'lazy', 'belongsTo'); return this; };

  qbProto.hydrate = async function (data: any) {
    if (!data) return data;
    const isSingle = !Array.isArray(data);
    let dataArray = isSingle ? [data] : data;
    await processHydration(this, dataArray, 'eager');
    if (this._mapHook) dataArray = dataArray.map(item => this._mapHook!(item));
    await processHydration(this, dataArray, 'lazy');
    return isSingle ? dataArray[0] : dataArray;
  };

  const originalThen = qbProto.then;
  qbProto.then = function (onFulfilled: any, onRejected: any) {
    if (!this._relations && !this._mapHook) return originalThen.call(this, onFulfilled, onRejected);
    const promise = (async () => {
      const rawData = await new Promise((resolve, reject) => { originalThen.call(this, resolve, reject); });
      return await this.hydrate(rawData);
    })();
    return promise.then(onFulfilled, onRejected);
  };

  qbProto.create = async function (data: any, pk = 'id') {
    const client = (this as any).client;
    const tableName = (this as any)._single?.table;

    // Membungkus seluruh proses dalam transaksi internal
    return await client.transaction(async (trx: Knex.Transaction) => {
      const isArray = Array.isArray(data);
      const dialect = client.dialect || client.config.client;

      let rawResult;

      // Gunakan .transacting(trx) agar query insert masuk ke dalam transaksi ini
      const queryBase = this.clone().transacting(trx);

      if (['pg', 'postgresql', 'sqlite3'].includes(dialect)) {
        // 1. PostgreSQL/SQLite
        rawResult = await queryBase.insert(data).returning("*");
      } else {
        // 2. MySQL/MariaDB
        const insertResult = await queryBase.insert(data);
        const lastId = Array.isArray(insertResult) ? insertResult[0] : insertResult;

        if (!isArray) {
          // Jika select ini gagal, transaksi akan rollback
          rawResult = [await trx(tableName).where(pk, lastId).first()];
        } else {
          rawResult = await trx(tableName)
            .where(pk, '>=', lastId)
            .orderBy(pk, 'asc')
            .limit(data.length);
        }
      }

      if (!rawResult || rawResult.length === 0) {
        throw new Error("[Create Error] Gagal mengambil data setelah insert.");
      }

      // 3. Proses Hydration (Jika relasi gagal diambil, insert juga dibatalkan)
      // Kita panggil hydrate melalui query builder yang sudah terikat transaksi
      const hydratedData = await this.clone().transacting(trx).hydrate(rawResult);

      return isArray ? hydratedData : hydratedData[0];
    });
  };

  qbProto.firstOrFail = async function () {
    const result = await this.clone().first();
    if (!result) throw new HTTPException(404, "Data tidak ditemukan!");
    const tableName = (this as any)._single?.table;
    return {
      ...result,
      update: async (update: any, pk = 'id') => {
        const client = (this as any).client;
        return await client.transaction(async (trx: any) => {
          await trx(tableName).where(pk, result[pk]).update(update);
          const updated = await trx(tableName).where(pk, result[pk]).first();
          Object.assign(result, updated);
          return updated;
        });
      },
      delete: async () => await (this as any).client(tableName).where('id', result.id).delete(),
    };
  };
  }

  qbProto.paginate = async function (params: any, options: any) {
    const qb = this.clone();

    const filters = Array.isArray(params.filters) ? params.filters : params.filters ? [params.filters] : [];
    if (filters.length) {
      qb.where((subQb: any) => {
        filters.forEach((f: any) => {
          try { applyFilters(subQb, typeof f === 'string' ? JSON.parse(f) : f, options?.dateCols); } catch (e) { console.error(e) }
        });
      });
    }

    const search = params.search ?? null;
    if (search && options?.searchableCols?.length) {
      qb.andWhere((subQb: any) => {
        for (const col of options.searchableCols!) {
          if ((subQb as any).orWhereILike) (subQb as any).orWhereILike(col, `%${search}%`);
          else subQb.orWhere(col, "ILIKE", `%${search}%`);
        }
      });
    }

    const sortings: any[] = Array.isArray(params.sortings) ? params.sortings : params.sortings ? [params.sortings] : [];
    sortings?.flatMap((s) => {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed;
        if (typeof parsed === "string") return [parsed];
        return [];
      } catch {
        return s.split(",");
      }
    })?.forEach((field) => {
      if (!field) return;
      const direction = field.startsWith("-") ? "DESC" : "ASC";
      const column = field.replace(/^-/, "");
      qb.orderBy(column, direction);
    });

    if ((this as any)._appendOrderBy) {
      (this as any)._appendOrderBy.forEach((s: any) => qb.orderBy(s.column, s.direction));
    }

    const totalRes = await (this as any).client.queryBuilder().from(qb.clone().clearOrder().as('t')).count('* as count').first();
    const total = Number((totalRes as any)?.count ?? 0);
    const page = Math.abs(Number(params.page) || 1);
    if (params.per_page == 'all' || params.per_page == 0) {
      const rawData = await qb;
      const data = await this.hydrate(rawData);
      return { data, paginate: { total, count: data.length, per_page: 'all', page, last_page: 1 } };
    }
    const perPage = Math.abs(Number(params.per_page) || 50);
    const rawData = await qb.offset((page - 1) * perPage).limit(perPage);
    const data = await this.hydrate(rawData);
    return { data, paginate: { total, count: data.length, per_page: perPage, page, last_page: Math.ceil(total / perPage) || 1 } };
  };
}



/**
 * 4. EXPORT
 */
const globalForKnex = globalThis as unknown as {
  __knexInstances?: Partial<Record<keyof typeof dbConfig, Knex>>;
};

const knexInstances = (globalForKnex.__knexInstances ??= {});

function getKnexInstance<K extends keyof typeof dbConfig>(name: K): Knex {
  if (!knexInstances[name]) {
    const rawConfig = dbConfig[name];
    const resolvedConfig =
      process.env.NODE_ENV !== 'production' && rawConfig?.pool
        ? { ...rawConfig, pool: { ...rawConfig.pool, min: 0 } }
        : rawConfig;
    const instance = knex(resolvedConfig);
    attachMethodsToInstance(instance);
    knexInstances[name] = instance;
  }
  return knexInstances[name]!;
}

export const db = {} as Record<keyof typeof dbConfig, Knex>;

(Object.keys(dbConfig) as Array<keyof typeof dbConfig>).forEach((name) => {
  Object.defineProperty(db, name, {
    enumerable: true,
    configurable: true,
    get: () => getKnexInstance(name),
  });
});
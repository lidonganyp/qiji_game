declare module "wx-server-sdk" {
  namespace cloud {
    function init(config?: { env?: string }): void;
    function getWXContext(): {
      OPENID: string;
      APPID: string;
      UNIONID: string;
    };
    function database(): Database;
    const DYNAMIC_CURRENT_ENV: unique symbol;
  }

  interface Database {
    collection(name: string): Collection;
    command: Command;
    runTransaction<T>(callback: (transaction: Transaction) => Promise<T>): Promise<T>;
  }

  interface Collection {
    where(condition: any): Query;
    orderBy(field: string, direction: "asc" | "desc"): Query;
    limit(max: number): Query;
    get(): Promise<{ data: any[] }>;
    add(options: { data: any }): Promise<{ _id: string }>;
    count(): Promise<{ total: number }>;
    doc(id: string): Document;
  }

  interface Query {
    where(condition: any): Query;
    orderBy(field: string, direction: "asc" | "desc"): Query;
    limit(max: number): Query;
    get(): Promise<{ data: any[] }>;
    count(): Promise<{ total: number }>;
  }

  interface Document {
    get(): Promise<{ data: any }>;
    set(options: { data: any }): Promise<{ stats: { created?: number; updated?: number } }>;
    update(options: { data: any }): Promise<{ stats: { updated: number } }>;
    remove(): Promise<{ stats: { removed: number } }>;
  }

  interface Transaction {
    collection(name: string): Collection;
  }

  interface Command {
    lt(value: any): any;
    lte(value: any): any;
    gt(value: any): any;
    gte(value: any): any;
    eq(value: any): any;
    neq(value: any): any;
    in(values: any[]): any;
    nin(values: any[]): any;
    and(...conditions: any[]): any;
    or(...conditions: any[]): any;
  }

  export = cloud;
}

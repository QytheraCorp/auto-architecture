export interface Welcome {
  title: string;
  subtitle: string;
}

export class HomeModel {
  getWelcome(): Welcome {
    return {
      title: "Welcome to __PROJECT_NAME__",
      subtitle: "MVC + TypeScript",
    };
  }
}

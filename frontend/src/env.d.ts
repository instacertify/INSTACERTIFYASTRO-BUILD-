declare namespace App {
  interface Locals {
    preview?: import('./preview/overrides').Preview;
    landingEdit?: { page: import('./lib/types').LandingPageRecord; dedicated: boolean };
  }
}

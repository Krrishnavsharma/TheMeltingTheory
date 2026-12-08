/* Everything the owner may want to change is in this file. */
const CONFIG = {
  name: "The Melting Theory",
  phone: "917717642253",              // country code + number, digits only
  phoneShown: "+91 77176 42253",
  instagram: "https://www.instagram.com/themeltingtheory",
  freeDeliveryAbove: 499,
  upiId: "",                          // e.g. "name@bank". Leave empty until the owner confirms it.
  fssai: "",                          // FSSAI number, shown in the footer when filled in

  /* Paste both from Supabase (see README) to make orders and insights
     reach the owner from every customer's phone. Empty = demo mode.
     Use only the public "anon" / "publishable" key, never the secret one. */
  supabaseUrl: "https://ejehmtztnrawwogfdkcs.supabase.co/rest/v1/",
  supabaseKey: "sb_publishable_RQCf-6Mg9QYCtRFTLz-OdA__FdKaVD-"
};

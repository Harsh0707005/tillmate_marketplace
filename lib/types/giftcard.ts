export interface GiftCardAmount {
  faceValue: number;
  faceValueCurrency: string;
  deliveredAmount: number;
  deliveryCurrencyCode: string;
  faceValueInWalletCurrency: number;
}

export interface GiftCard {
  skuId: number;
  skuName: string;
  discount: number;
  min: GiftCardAmount;
  max: GiftCardAmount;
  exchangeRate: number;
  productId: number;
  productName: string;
  category: string;
  isSalesTaxCharged: boolean;
  salesTax: number;
  countryCode: string;
  validity: string;
  productDescription: string | null;
  localPhoneNumberLength: number;
  internationalCountryCode: string[];
  allowDecimal: boolean;
  fee: number;
  operatorId: number;
  operatorName: string;
  imageUrl: string;
  additionalInformation: string;
  region: string | null;
  deliveryAmountType: string | null;
  subCategory: string;
  requireFetchBundle: boolean;
}

export interface GiftCardApiResponse {
  next?: number;
  next_cursor?: number;
  responseCode: string;
  responseMessage: string;
  payLoad: GiftCard[];
}

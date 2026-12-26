import { handleEnquiryRequest, type EnquiryEnv } from '../../src/server/enquiry';

export async function onRequestPost(context: {
  request: Request;
  env: EnquiryEnv;
}): Promise<Response> {
  return handleEnquiryRequest(context.request, context.env);
}

export async function onRequest(context: {
  request: Request;
  env: EnquiryEnv;
}): Promise<Response> {
  return handleEnquiryRequest(context.request, context.env);
}

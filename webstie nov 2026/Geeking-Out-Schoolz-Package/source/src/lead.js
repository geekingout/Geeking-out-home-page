// Lead capture shared by the website's contact form, the 3D studio and the guide.
// Kept dependency-free so the website can send a lead without loading
// the store shell or three.js.
//
// Submissions go to the SchoolzCMS form pipeline (same origin — the site is
// hosted on the platform's deployment), landing in the CMS under the
// `geekingout` school's "Start a project" form, whose fields mirror this
// page's. The pipeline re-checks the honeypot (`trap`) and fill time
// (`elapsedMs`) server-side, rate-limits by IP, and answers validation
// failures as 400 {error, field:<field id>}.
export const LEAD_ENDPOINT='/api/submit-form';
export const LEAD_FORM_ID='a7598e8c-de74-4d4d-a0ed-efcf23f3bca5';
const LEAD_FIELD_IDS={name:'f_name',email:'f_email',organization:'f_organization',description:'f_description'};

export function validateContact({name,email,description}){const errors={};if(!name?.trim())errors.name='Please tell us your name.';if(!email?.trim())errors.email='Please enter your email address.';else if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()))errors.email='That email address does not look right.';if(!description?.trim())errors.description='Please describe your project.';return errors;}

export async function sendLead(payload,{fetcher=fetch,timeout=20000}={}){
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    const body={formId:LEAD_FORM_ID,data:{f_name:payload.name,f_email:payload.email,f_organization:payload.organization||'',f_description:payload.description},elapsedMs:payload.elapsedMs};
    if(payload.website)body.trap=payload.website;
    // Where the lead came from (SchoolzCMS 076): the pipeline keeps only its known keys.
    if(payload.attribution&&typeof payload.attribution==='object')body.attribution=payload.attribution;
    const response=await fetcher(LEAD_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
    let result=null;try{result=await response.json()}catch{}
    if(response.ok&&result?.ok)return{ok:true,submissionId:result.submissionId};
    if(response.status===400&&result?.field){const short=Object.entries(LEAD_FIELD_IDS).find(([,id])=>id===result.field)?.[0];if(short)return{ok:false,code:'validation',fields:{[short]:result.error||'Please check this field.'}}}
    throw new Error(result?.error||'We couldn’t save your message just now. Your details are still here, so check your connection and try again.');
  }finally{clearTimeout(timer)}
}

// The guide's lead card sends the conversation itself as the project
// description, so the visitor retypes nothing and the team reads the context.
// The CMS caps a textarea at 5,000 characters; the oldest turns go first.
export const LEAD_DESCRIPTION_LIMIT=4800;
// `backup` marks a lead taken by Olivia's backup script (2026-12-17), so the
// team knows her AI was offline and the visitor got no real answer.
export function conversationSummary(messages,{host='geekingout.net',limit=LEAD_DESCRIPTION_LIMIT,backup=false}={}){
  const head=backup?`From the chat with Olivia on ${host}. Her AI answers were offline, so she took the visitor’s details for the team:`:`From the chat with Olivia, our AI guide, on ${host}:`;
  const turns=(Array.isArray(messages)?messages:[]).filter(m=>m&&typeof m.content==='string'&&m.content.trim()).map(m=>`${m.role==='user'?'Visitor':'Olivia'}: ${m.content.trim()}`);
  while(turns.length>1&&`${head}\n\n${turns.join('\n\n')}`.length>limit)turns.shift();
  const text=`${head}\n\n${turns.join('\n\n')}`;
  return text.length>limit?`${text.slice(0,limit-1)}…`:text;
}

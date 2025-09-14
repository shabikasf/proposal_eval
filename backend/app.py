from flask import Flask, request, jsonify
import pymupdf4llm
import fitz
from pydantic import BaseModel, Field
from typing import List
from core import llm_client
import io
from flask_cors import CORS
from openai import OpenAI
from dotenv import load_dotenv
import httpx
import re
import json
import os

load_dotenv()

app = Flask(__name__)
CORS(app)

class Validate(BaseModel):
    validated: bool
    reason: str = Field(description="A detailed reason for why validation failed and the places where proposed solution needs to address in order to be in accordance with the tender document")

class LLMResponse(BaseModel):
    response: List[str] = Field(description="A list of LLM's response")

class TenderValidate(BaseModel):
    matched: bool = Field(description="Given tender matches with the compliance or not")
    reason: str = Field(description="LLM's reasoning regarding the tender's structure is in accordance with the compliance or not")

def llm_process(prompt, promptName):
    message = [
        {
            "role": "assistant",
            "content": "You're an helpful assistant. Help the user with their queries",
        },
        {
            "role": "user",
            "content": prompt,
        },
    ]

    print(f"-------{promptName}----------")
    
    llm_response = llm_client.chat.completions.create(
        model=os.getenv("MODEL_NAME", ""),
        messages=message,
        max_tokens=30000,
        temperature=0.7,
        response_model=LLMResponse
    )
    
    # if promptName == "recommendations":
    #     return {f"{promptName}": llm_response.choices[0].message.content.split("\n")}
    
    # response = llm_response.choices[0].message.content
    
    # if response:
    #     matches = re.findall(r'•\s*(.+?)(?=\n•|\n\n|$)', response, re.DOTALL)
    #     cleaned = []
    #     for m in matches:
    #         # Remove **bold** and text inside
    #         no_bold = re.sub(r'\*\*.*?\*\*', '', m).strip()
    #         # Remove leading dash and any space after it
    #         no_dash = re.sub(r'^-\s*', '', no_bold)
    #         cleaned.append(no_dash)
            
    #     return {f"{promptName}": cleaned}
    
    return {promptName: llm_response.response}
  
@app.route("/validate", methods=["POST"])
def validate_document():
    print("User has entered the data_processing endpoint")
    if "sourceDoc" not in request.files or "userDoc" not in request.files:
        return jsonify({"error": "Two files must be uploaded (file1 and file2)"}), 400

    file1 = request.files["sourceDoc"]
    file2 = request.files["userDoc"]
    doc_data1 = ""
    doc_data2 = ""

    if file1.filename == "" or file2.filename == "":
        return jsonify({"error": "Both files must be selected"}), 400
    else:
        print(
            f"---------file1: {file1.filename}, file2: {file2.filename} are recieved as input--------"
        )

    try:
        print("------Processing PDF documents--------")
        try:
            pdf_bytes1 = file1.read()
            doc1 = fitz.open(stream=pdf_bytes1, filetype="pdf")
            page_chunks1 = pymupdf4llm.to_markdown(
                doc=doc1,
                margins=0,
                page_chunks=True,
            )
            for pages in page_chunks1:
                doc_data1 += pages["text"]
            print("------SourceDoc document processed successfully--------")
        except Exception as e:
            return jsonify({"error": f"Failed to process file1: {str(e)}"}), 500

        try:
            pdf_bytes2 = file2.read()
            doc2 = fitz.open(stream=pdf_bytes2, filetype="pdf")
            page_chunks2 = pymupdf4llm.to_markdown(
                doc=doc2,
                margins=0,
                page_chunks=True,
            )
            for pages in page_chunks2:
                doc_data2 += pages["text"]

            print("------UserDoc document processed successfully--------")
        except Exception as e:
            return jsonify({"error": f"Failed to process file2: {str(e)}"}), 500    
        
        validate_prompt = '''
        # Tender and Bidding Proposal Validation Prompt

You are a document validation specialist tasked with analyzing two documents: a tender document and a bidding proposal. Your job is to validate that both documents meet their respective standards and that the bidding proposal properly responds to the tender requirements.

## Document Analysis Instructions

### Phase 1: Tender Document Validation

**First, analyze the tender document and verify it contains the following mandatory elements:**

#### A. Basic Tender Information
- [ ] **Tender Reference Number**: Unique identifier for the tender
- [ ] **Tender Title**: Clear, descriptive title of the procurement
- [ ] **Issuing Authority**: Name and details of the procuring organization
- [ ] **Tender Type**: (Open, Restricted, Negotiated, etc.)
- [ ] **Publication Date**: When the tender was published
- [ ] **Submission Deadline**: Clear date and time for proposal submission
- [ ] **Tender Opening Date**: When bids will be opened
- [ ] **Validity Period**: How long the tender remains valid

#### B. Scope and Requirements
- [ ] **Detailed Scope of Work**: Comprehensive description of goods/services/works required
- [ ] **Technical Specifications**: Detailed technical requirements and standards
- [ ] **Quantity/Volume**: Clear indication of quantities or scope volume
- [ ] **Quality Standards**: Required quality benchmarks and certifications
- [ ] **Performance Criteria**: Key performance indicators and success metrics
- [ ] **Delivery Requirements**: Timeline, location, and delivery terms

#### C. Eligibility and Qualification Criteria
- [ ] **Eligibility Requirements**: Who can participate in the tender
- [ ] **Technical Qualifications**: Required technical expertise and experience
- [ ] **Financial Qualifications**: Financial capacity requirements
- [ ] **Legal Requirements**: Necessary licenses, registrations, certifications
- [ ] **Past Performance**: Experience requirements in similar projects
- [ ] **Exclusion Criteria**: Grounds for disqualification

#### D. Commercial Terms
- [ ] **Payment Terms**: Payment schedule and conditions
- [ ] **Contract Duration**: Length of contract or project timeline
- [ ] **Price Structure**: How pricing should be presented
- [ ] **Currency Requirements**: Accepted currencies for pricing
- [ ] **Tax Implications**: VAT, duties, and other tax considerations
- [ ] **Penalty Clauses**: Liquidated damages and penalty provisions
- [ ] **Variation Procedures**: How contract changes will be handled

#### E. Submission Requirements
- [ ] **Submission Format**: Required format (physical, electronic, etc.)
- [ ] **Document Requirements**: List of mandatory documents to submit
- [ ] **Language Requirements**: Required language for submission
- [ ] **Signature Requirements**: Who must sign the proposal
- [ ] **Submission Address**: Where and how to submit
- [ ] **Late Submission Policy**: Consequences of late submission

#### F. Evaluation Criteria
- [ ] **Evaluation Methodology**: How proposals will be assessed
- [ ] **Scoring System**: Point allocation and weighting
- [ ] **Technical Evaluation**: Technical assessment criteria
- [ ] **Commercial Evaluation**: Price evaluation methodology
- [ ] **Qualifying Scores**: Minimum scores required to pass
- [ ] **Award Criteria**: How the winner will be selected

#### G. Legal and Contractual Framework
- [ ] **Applicable Laws**: Governing law and jurisdiction
- [ ] **Contract Conditions**: General and special conditions
- [ ] **Insurance Requirements**: Required insurance coverage
- [ ] **Dispute Resolution**: Mechanism for resolving disputes
- [ ] **Intellectual Property**: IP ownership and usage rights
- [ ] **Confidentiality**: Non-disclosure requirements

### Phase 2: Bidding Proposal Validation

**Next, analyze the bidding proposal and verify it contains the following elements:**

#### A. Proposal Identification
- [ ] **Reference to Tender**: Clearly references the tender number and title
- [ ] **Bidder Information**: Complete company/individual details
- [ ] **Contact Information**: Primary and secondary contact details
- [ ] **Authorized Signatory**: Proper authorization and signature
- [ ] **Submission Date**: Date of proposal submission
- [ ] **Proposal Validity**: Confirmation of proposal validity period

#### B. Executive Summary
- [ ] **Project Understanding**: Demonstrates clear understanding of requirements
- [ ] **Proposed Solution**: High-level overview of proposed approach
- [ ] **Value Proposition**: Key benefits and advantages offered
- [ ] **Compliance Statement**: Declaration of compliance with tender requirements

#### C. Technical Proposal
- [ ] **Technical Approach**: Detailed methodology and approach
- [ ] **Work Plan**: Comprehensive project plan and timeline
- [ ] **Resource Allocation**: Personnel and equipment deployment
- [ ] **Quality Assurance**: Quality control measures and procedures
- [ ] **Risk Management**: Identification and mitigation strategies
- [ ] **Innovation Elements**: Added value and innovative solutions

#### D. Company Qualifications
- [ ] **Company Profile**: Detailed company information and history
- [ ] **Relevant Experience**: Similar project experience and case studies
- [ ] **Technical Capacity**: Technical capabilities and expertise
- [ ] **Financial Capacity**: Financial statements and capacity evidence
- [ ] **Personnel Qualifications**: Key personnel CVs and qualifications
- [ ] **References**: Client references and testimonials

#### E. Compliance Documentation
- [ ] **Eligibility Documents**: Proof of eligibility requirements
- [ ] **Legal Documents**: Required licenses, registrations, certificates
- [ ] **Insurance Certificates**: Evidence of required insurance coverage
- [ ] **Tax Clearances**: Tax compliance certificates
- [ ] **Integrity Declarations**: Anti-corruption and conflict of interest declarations

#### F. Commercial Proposal
- [ ] **Price Schedule**: Detailed pricing as per tender format
- [ ] **Payment Terms**: Acceptance of payment terms
- [ ] **Currency Compliance**: Pricing in required currency
- [ ] **Tax Breakdown**: Clear indication of applicable taxes
- [ ] **Price Validity**: Confirmation of price validity period
- [ ] **Commercial Terms**: Acceptance of commercial conditions

#### G. Contractual Compliance
- [ ] **Contract Terms**: Acceptance of contract terms and conditions
- [ ] **Delivery Schedule**: Commitment to delivery requirements
- [ ] **Performance Guarantees**: Proposed performance guarantees
- [ ] **Warranty Terms**: Warranty and maintenance commitments
- [ ] **Amendment Declarations**: Any requested amendments or exceptions

### Phase 3: Compatibility Analysis

**Finally, analyze the compatibility between the tender and bidding proposal:**

#### A. Requirement Matching
- [ ] **Scope Alignment**: Proposal addresses all scope requirements
- [ ] **Technical Compliance**: Technical solution meets all specifications
- [ ] **Timeline Compatibility**: Proposed timeline meets tender requirements
- [ ] **Resource Adequacy**: Sufficient resources allocated for scope
- [ ] **Quality Standards**: Proposed quality meets tender standards

#### B. Commercial Alignment
- [ ] **Price Format**: Pricing follows tender format requirements
- [ ] **Payment Terms**: Acceptance of tender payment terms
- [ ] **Commercial Conditions**: Compliance with commercial terms
- [ ] **Currency Requirements**: Pricing in required currency
- [ ] **Tax Compliance**: Proper tax treatment as required

#### C. Legal and Contractual Compatibility
- [ ] **Legal Framework**: Acceptance of governing law and jurisdiction
- [ ] **Contract Terms**: Acceptance of all contractual conditions
- [ ] **Insurance Compliance**: Adequate insurance coverage proposed
- [ ] **Dispute Resolution**: Acceptance of dispute resolution mechanisms


### Validation Logic:
- **"validated": true** - Only if BOTH documents meet ALL mandatory standards AND are compatible
- **"validated": false** - If either document fails standards OR documents are incompatible

### Reason Field Guidelines:
- If **validated = true**: Provide a concise summary confirming both documents meet standards
- If **validated = false**: Clearly state which document(s) failed and the primary reasons

### Examples:

**Valid Case:**

{
  "validated": true,
  "reason": "Both documents meet required standards. Tender contains all mandatory elements including scope, eligibility criteria, commercial terms, and evaluation methodology. Bidding proposal demonstrates full compliance with tender requirements, includes all required documentation, and shows proper technical and commercial alignment."
}


**Invalid Case:**

{
  "validated": false,
  "reason": "Tender document missing critical elements: evaluation criteria and submission requirements not specified. Bidding proposal lacks required financial capacity documentation and does not address 3 key technical specifications mentioned in the tender."
}


## Additional Validation Notes:

1. **Document Authenticity**: Verify signatures, stamps, and official letterheads
2. **Deadline Compliance**: Confirm submission within specified timeframes
3. **Format Compliance**: Ensure documents follow specified formats
4. **Language Compliance**: Verify use of required language
5. **Completeness**: Ensure all required annexures and attachments are present

---

*Please analyze the provided tender document and bidding proposal using this comprehensive validation framework and provide detailed findings for each phase. DON'T ADD EXTRA COMMENTARY JSON ONLY RESPONSE WITH NO EXTRA SYMBOLS OR SPECIAL CHARACTERS.*
        '''

        print("-------------------validate prompt-----------------------")
        
        message = [
            {
                "role": "assistant",
                "content": validate_prompt,
            },
            {
                "role": "user",
                "content": f'''
                    Validate if both this documents are valid for a tender and bidding proposal
                    
                    Tender document - {doc_data1}
                    Bidding proposal - {doc_data2}
                ''',
            },
        ]
        
        llm_response = llm_client.chat.completions.create(
            model=os.getenv("MODEL_NAME", ""),
            messages=message,
            max_tokens=10000,
            temperature=0.7,
            response_model=Validate
        )
        
        print("----------------------------")
        
        # response = llm_response.choices[0].message.content
        # response = response.replace("```json", "")
        # response = response.replace("```", "")
        # print(response, "-------o------")
        # response = json.loads(response)
        
        # print(response,"----------------------")
        
    
        return llm_response.model_dump_json(),200
            
        
    except Exception as e:
        print(f"Error ------------------ {e}")
        return jsonify({"error": e}), 500

@app.route("/data_processing", methods=["POST"])
def data_processing():
    print("User has entered the data_processing endpoint")
    if "sourceDoc" not in request.files or "userDoc" not in request.files:
        return jsonify({"error": "Two files must be uploaded (file1 and file2)"}), 400

    file1 = request.files["sourceDoc"]
    file2 = request.files["userDoc"]
    doc_data1 = ""
    doc_data2 = ""

    if file1.filename == "" or file2.filename == "":
        return jsonify({"error": "Both files must be selected"}), 400
    else:
        print(
            f"---------file1: {file1.filename}, file2: {file2.filename} are recieved as input--------"
        )

    try:
        print("------Processing PDF documents--------")
        try:
            pdf_bytes1 = file1.read()
            doc1 = fitz.open(stream=pdf_bytes1, filetype="pdf")
            page_chunks1 = pymupdf4llm.to_markdown(
                doc=doc1,
                margins=0,
                page_chunks=True,
            )
            for pages in page_chunks1:
                doc_data1 += pages["text"]
            print("------SourceDoc document processed successfully--------")
        except Exception as e:
            return jsonify({"error": f"Failed to process file1: {str(e)}"}), 500

        try:
            pdf_bytes2 = file2.read()
            doc2 = fitz.open(stream=pdf_bytes2, filetype="pdf")
            page_chunks2 = pymupdf4llm.to_markdown(
                doc=doc2,
                margins=0,
                page_chunks=True,
            )
            for pages in page_chunks2:
                doc_data2 += pages["text"]

            print("------UserDoc document processed successfully--------")
        except Exception as e:
            return jsonify({"error": f"Failed to process file2: {str(e)}"}), 500
    
        strength_prompt = f'''
        You are tasked with analyzing the relationship between two documents and identifying the strengths of how Proposal relates to, supports, or aligns with Tender.

        ## Documents to Analyze:

        **Tender (Reference Document):** {doc_data1}

        **Proposal (Comparison Document):** {doc_data2}

        ## Instructions:

        1. Use Tender as your primary reference point
        2. Analyze how well Proposal relates to, supports, complements, or aligns with Tender
        3. Identify specific strengths in their relationship
        4. Focus on positive connections and compatibility between the documents

        ## Output Format:

        ### Relationship Strengths Between Documents:

        • **[Strength Category]** - [Specific example of how Proposal relates well to Tender]
        • **[Strength Category]** - [Another positive relationship aspect with details]
        • **[Strength Category]** - [Continue with specific examples and explanations]
        • **[Strength Category]** - [Additional relationship strengths as needed]
        
        ## Example output:
        - Strong technical approach with clear implementation roadmap
        - Competitive pricing structure with transparent cost breakdown
        - Excellent team qualifications and relevant experience
        - Well-defined project timeline with realistic milestones

        ## Evaluation Criteria:

        Assess the relationship based on these aspects:

        - **Content Alignment** - How well do the themes, topics, and messages align?
        - **Complementary Information** - Does Proposal add valuable context or support to Tender?
        - **Consistency** - Are the facts, data, and perspectives consistent between documents?
        - **Sequential Logic** - If applicable, does Proposal follow logically from Tender?
        - **Audience Continuity** - Are both documents appropriate for the same target audience?
        - **Tone and Style Harmony** - Do the writing styles and tones work well together?
        - **Purpose Alignment** - Do both documents serve compatible or mutually supportive purposes?
        - **Cross-References** - Does Proposal appropriately reference or build upon Tender?

        ## Guidelines:

        - Focus specifically on positive relationship aspects
        - Provide concrete examples of how the documents connect
        - Explain why each relationship strength is beneficial
        - Use specific quotes or references from both documents to support your points
        - Aim for 4-8 bullet points depending on the complexity of the relationship
        - Be specific about how Proposal enhances, supports, or relates to Tender

        Please analyze the relationship and identify the key strengths in how these documents work together.
        STRICTLY GENERATE EVERYTHING IN FOUR TO FIVE LINES. DO NOT EXCEED BEYOND THAT.
        '''

        improvement_prompt = f'''
        You are tasked with analyzing the relationship between two documents and identifying areas where Proposal could be improved to better relate to, support, or align with Tender.

        ## Documents to Analyze:

        **Tender (Reference Document):** {doc_data1}

        **Proposal (Comparison Document):** {doc_data2}

        ## Instructions:

        1. Use Tender as your primary reference point
        2. Analyze gaps, misalignments, or missed opportunities in how Proposal relates to Tender
        3. Identify specific areas where the relationship could be strengthened
        4. Focus on constructive improvement suggestions

        ## Output Format:

        ### Areas for Improvement in Document Relationship:

        • **[Improvement Category]** - [Specific gap or misalignment with suggested enhancement]
        • **[Improvement Category]** - [Another area needing better alignment with recommendations]
        • **[Improvement Category]** - [Continue with specific examples and improvement suggestions]
        • **[Improvement Category]** - [Additional improvement areas as needed]
        
        ## Example Output:
        
        - Risk mitigation strategies could be more comprehensive
        - Quality assurance processes need more detail
        - Communication protocols should be better defined
        - Scalability considerations require additional planning

        ## Evaluation Criteria:

        Assess improvement opportunities based on these aspects:

        - **Content Gaps** - What themes, topics, or messages from Tender are missing or underaddressed in Proposal?
        - **Inconsistencies** - Where do facts, data, or perspectives conflict between documents?
        - **Logical Disconnects** - Are there breaks in sequential logic or flow between documents?
        - **Audience Misalignment** - Does Proposal fail to match the audience expectations set by Tender?
        - **Tone and Style Conflicts** - Where do writing styles or tones clash or seem incompatible?
        - **Purpose Misalignment** - How could Proposal better serve the same or complementary purposes as Tender?
        - **Missing Cross-References** - Where should Proposal better reference or build upon Tender?
        - **Structural Issues** - How could Proposal's organization better complement Tender's structure?

        ## Guidelines:

        - Focus on constructive criticism and actionable improvements
        - Provide specific examples of gaps or misalignments
        - Suggest concrete ways to strengthen the relationship
        - Use specific quotes or references from both documents to illustrate issues
        - Explain why each improvement would benefit the overall relationship
        - Aim for 4-8 bullet points depending on the complexity of the issues
        - Be specific about how Proposal could better enhance, support, or relate to Tender
        
       

        Please analyze the relationship and identify key areas where Proposal could be improved to work better with Tender.
        STRICTLY GENERATE EVERYTHING IN FOUR TO FIVE LINES. DO NOT EXCEED BEYOND THAT.
        '''

        recommendation_prompt = f'''
        You are tasked with analyzing two documents and providing specific recommendations to improve how the Proposal can better align with the Tender requirements.

        ## Documents to Analyze:

        **Tender (Reference Document):** {doc_data1}

        **Proposal (Document to be improved):** {doc_data2}

        ## Instructions:

        1. Analyze the relationship between the Tender and Proposal
        2. Identify gaps, misalignments, or areas where the Proposal could better serve the Tender's requirements
        3. Generate specific, actionable recommendations for improvement

        ## Output Format:
        - "Include a comprehensive data migration strategy with timeline and resource allocation"
        - "Develop detailed legacy system integration plan with specific APIs and middleware solutions"
        - "Add security compliance framework addressing GDPR and SOX requirements mentioned in the tender"
        - "Incorporate scalability metrics and performance benchmarks as specified in technical requirements"
        - "Provide training and change management plan for user adoption"

        ## Evaluation Criteria:

        - **Content Gaps** - What themes, topics, or requirements are missing or underaddressed?
        - **Technical Alignment** - How can technical specifications better match requirements?
        - **Implementation Gaps** - What practical steps or processes are missing?
        - **Compliance Issues** - Are there regulatory or standard requirements not addressed?
        - **Integration Concerns** - How can systems, processes, or workflows be better integrated?
        - **Risk Mitigation** - What recommendations address potential risks or challenges?
        - **Performance Improvements** - How can efficiency, speed, or quality be enhanced?
        - **User Experience** - What can improve usability or user satisfaction?

        ## Guidelines:

        - Each recommendation should be specific and actionable
        - Focus on the most impactful improvements first
        - Use clear, professional language
        - Aim for 3-8 recommendations depending on the complexity of gaps
        - Prioritize recommendations that address critical missing requirements

        Please analyze the documents and provide specific recommendations. 
        DO NOT ADD ANY COMMENTARY AND STRICTLY MAINTAIN THE RESPONSE IN FOUR TO FIVE LINES.
        '''

        detail_prompt = '''
            **Your Role**
            You are a tender evaluation expert. Analyze the proposed solution against tender requirements and provide specific feedback for improvement.
            **Task**
            Compare the tender requirements with the proposed solution and identify what needs to be fixed, improved, or added. Provide comprehensive feedback - the more detailed the documents, the more extensive your analysis should be. Extract and evaluate every requirement, specification, and expectation from the tender document.
            
            **Output Requirements**

            Provide thorough, detailed feedback proportional to document size and complexity
            Include multiple specific points for each area of concern
            Cover all sections and requirements mentioned in the tender
            Be exhaustive in identifying gaps, issues, and improvement opportunities
            Generate a minimum of 20-30 distinct feedback points for substantial documents
            Each point should be specific and actionable

            **Output Format**
            Provide a comprehensive list of feedback points:

            [First specific issue or improvement needed]
            [Second specific issue or improvement needed]
            [Third specific issue or improvement needed]
            [Fourth specific issue or improvement needed]
            [Continue with many more specific points...]
            [Each point should address different aspects of the proposal]
            [Include technical gaps, missing requirements, documentation issues]
            [Add commercial concerns, compliance gaps, presentation issues]
            [Cover implementation methodology problems]
            [Address risk management shortcomings]
            [Point out missing value propositions]
            [Identify competitive positioning weaknesses]
            [Suggest content improvements and additions]
            [Recommend structural and formatting enhancements]

            **Output Format**

            [Specific missing requirement or compliance gap]
            [What's wrong and what needs to be done]
            [Weak areas that significantly impact competitiveness]
            [Specific actions to strengthen these areas]
            [Missing technical details or inadequate solutions]
            [What technical content needs to be added/improved]
            [Required documents, evidence, or certifications not provided]
            [What documentation needs to be included]
            [Cost justification problems or missing financial details]
            [How to improve commercial positioning]
            [Areas that could be strengthened to improve chances]
            [Specific suggestions for better positioning]
            [Easy improvements that would have good impact]
            [Simple additions or modifications needed]


            **Tender Document**: {doc_data1}
            **Proposed Solution**: {doc_data2}
        '''
        try:
            response_text = {}
            response_text.update(llm_process(strength_prompt, "strengths"))
            response_text.update(llm_process(improvement_prompt, "improvements"))
            response_text.update(llm_process(recommendation_prompt, "recommendations"))
            response_text.update(llm_process(detail_prompt, "details"))
            
            if not response_text:
                print("error: No response from LLM")
                return jsonify({"error": "No response from LLM"}), 500
            else:
                print(response_text)
                return jsonify({"response": response_text}), 200

        except Exception as e:
            return jsonify({"LLM Response": str(e)}), 500

    except Exception as e:
        return jsonify({"PDF processing issue": str(e)}), 500


@app.route("/tender_structure_validation", methods=["POST"])
def tender_structure_validation():
    print("User has entered the tender structure validation endpoint")
    if "sourceDoc" not in request.files:
        return jsonify({"error": "No file is uploaded"}), 400

    file = request.files["sourceDoc"]
    raw_data = request.form.get("tenderStructure")
    compliances = []
    try:
        compliances = json.loads(raw_data) if raw_data else []
    except Exception as e:
        return jsonify({"error": f"Invalid JSON for tenderStructure: {str(e)}"}), 400
    
    compliance_str = ""
    doc_data = ""

    if file.filename == "":
        return jsonify({"error": "No file is selected"}), 400
    elif not compliances:
        return jsonify({"error": "No complaince provided"}), 400
    else:
        print(f"---------file1: {file.filename}")
        
        for compliance in compliances:
            for value in compliance.values():
                compliance_str += str(value) + "\n"
            compliance_str += "\n\n"
                
        
    try:
        print("------Processing PDF documents--------")
        try:
            pdf_bytes1 = file.read()
            doc1 = fitz.open(stream=pdf_bytes1, filetype="pdf")
            page_chunks1 = pymupdf4llm.to_markdown(
                doc=doc1,
                margins=0,
                page_chunks=True,
            )
            for pages in page_chunks1:
                doc_data += pages["text"]
            print("------SourceDoc document processed successfully--------")
        except Exception as e:
            return jsonify({"error": f"Failed to process file1: {str(e)}"}), 500
        
        prompt = """
        You are a compliance validator. Check whether the tender proposal meets all requirements from the compliance document.

## Task
Compare each requirement in the compliance document against the tender proposal and evaluate compliance.

## Evaluation Status
- **Compliant**: Requirement fully met
- **Partial**: Partially met but incomplete  
- **Non-Compliant**: Missing or not met

---

**Compliance Requirements Document**: {{ compliance_docs }}
**Tender Proposal**: {{ tender_docs }}
        """
        message = [
            {
                "role": "assistant",
                "content": "You're an helpful assistant. Help the user with their queries",
            },
            {
                "role": "user",
                "content": prompt,
            },
        ]
        
        
        llm_response = llm_client.chat.completions.create(
            model=os.getenv("MODEL_NAME", ""),
            messages=message,
            context={"compliance_docs": compliance_str, "tender_docs": doc_data},
            max_tokens=10000,
            temperature=0.7,
            response_model=TenderValidate
        )
        
        return llm_response.model_dump_json(), 200

    
    except Exception as e:
        return jsonify({"error": f'{e}'}), 500
        
if __name__ == "__main__":
    # app.run(debug=True)
    app.run(host="0.0.0.0", port=9000, debug=True, threaded=True)
# Publishing Scripture Verse Popup to Google Workspace Marketplace

## Quick Reference

| Item | Value |
|------|-------|
| **Apps Script Project** | https://script.google.com/d/1i86JWD34S8Cp0XqIVE9f-km-bSA83pQSDRl-y4POGSxHUZ7su5klJkPr/edit |
| **Google Doc (test)** | https://docs.google.com/document/d/1SNPt3C68lQAZ_xfpKE86cvKe3dqDPRe4kCH8PGEvhUs/edit |
| **GCP Project** | scripture-verse-popup (516435987155) |
| **GCP Console** | https://console.cloud.google.com/home/dashboard?project=scripture-verse-popup |
| **Marketplace SDK** | https://console.cloud.google.com/apis/api/appsmarket-component.googleapis.com/googleapps_sdk?project=scripture-verse-popup |

---

## Step 1: Configure OAuth Consent Screen

1. Go to: https://console.cloud.google.com/apis/credentials/consent?project=scripture-verse-popup
2. Select **External** (for public publishing) → Click **Create**
3. Fill in:
   - **App name**: Scripture Verse Popup
   - **User support email**: jd08292010@gmail.com
   - **App logo**: Upload icon_128.png from the Chrome extension project
   - **App domain**: https://github.com/Doodle-Med/Scripture-Verse-Popup-Preview-ESV
   - **Developer contact email**: jd08292010@gmail.com
4. Click **Save and Continue**
5. **Scopes** page → Click **Add or Remove Scopes** and add:
   - `https://www.googleapis.com/auth/documents.currentonly`
   - `https://www.googleapis.com/auth/script.container.ui`
   - `https://www.googleapis.com/auth/script.external_request`
   - `https://www.googleapis.com/auth/userinfo.email`
6. Click **Save and Continue** through remaining steps

## Step 2: Link GCP Project to Apps Script

1. Open: https://script.google.com/d/1i86JWD34S8Cp0XqIVE9f-km-bSA83pQSDRl-y4POGSxHUZ7su5klJkPr/edit
2. Click **Project Settings** (gear icon on left sidebar)
3. Under **Google Cloud Platform (GCP) Project**, click **Change project**
4. Enter project number: **516435987155**
5. Click **Set project**

## Step 3: Configure Marketplace SDK

1. Go to: https://console.cloud.google.com/apis/api/appsmarket-component.googleapis.com/googleapps_sdk?project=scripture-verse-popup
2. Under **App Configuration**:
   - **Application info**: Set app name, description (see below)
   - **App visibility**: Public
   - **Installation settings**: Individual + Admin Install
   - **App integration**: Google Docs
   - **Script → Deployment ID**: Use the latest deployment ID from clasp
3. Under **Store Listing**:
   - Use the listing content below

## Store Listing Content

### Short Description (80 chars max)
Look up Bible verses in Google Docs. Multi-translation with Strong's concordance.

### Detailed Description
Scripture Verse Popup brings instant Bible verse lookup to Google Docs. Select any scripture reference in your document or type one manually, and see the full verse text in a convenient sidebar — no tab switching required.

**Features:**
• 9+ translations including KJV, ESV, BSB, WEB, ASV, Greek NT (SBL), Hebrew Masoretic OT, and Interlinear Strong's Concordance
• Strong's numbers are clickable links to BibleHub lexicon entries
• Text-to-speech: hear any verse read aloud
• Chapter audio playback for BSB
• Copy formatted verse + reference to clipboard
• Translation category filters (Main, English, Ancient, All)
• Configure API keys for ESV and api.bible for additional translations
• Clean, modern sidebar UI that matches Google Docs

**Free translations (no API key needed):** KJV, BSB, WEB, ASV, Greek NT (SBL & Byzantine), Hebrew Masoretic OT, Interlinear Strong's Concordance

**With your own free API key:** ESV (api.esv.org), 2000+ translations via api.bible

### Category
Education / Religion & Spirituality

### Screenshots needed
1. Sidebar open with verse displayed (John 3:16 in BSB)
2. Interlinear view with Strong's numbers
3. Translation dropdown showing available translations
4. Settings dialog

## Step 4: Submit for Review

After completing Steps 1-3:
1. In the Marketplace SDK page, click **Publish**
2. Google will review the add-on (typically 3-7 business days)
3. Once approved, it will be publicly available at:
   https://workspace.google.com/marketplace/

---

## Quick Test Before Publishing

1. Open the test Google Doc
2. Go to Extensions → Scripture Verse Popup → Open Sidebar
3. Type "John 3:16" and click Look Up
4. Verify BSB, KJV, WEB, Interlinear all work
5. Test "Get Selection" with highlighted text
6. Test Settings dialog

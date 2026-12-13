// Generated from backend/openapi.json by tools/api-types. Do not edit: run `npm run api:types`.

export interface paths {
    "/api/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Health
         * @description Checks that the API runs and reaches its database.
         */
        get: operations["get_health"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/signup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sign Up
         * @description Creates a user or business account and logs in. Answers 409 if the email is already used.
         */
        post: operations["sign_up"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Log In
         * @description The same route serves the three interfaces. The role is in the answer.
         *
         *     An unknown email and a wrong password get the same answer (401, `invalid_credentials`). After
         *     5 failed attempts for one email, or 30 from one address, in 15 minutes, it answers 429.
         */
        post: operations["log_in"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Current Account */
        get: operations["get_current_account"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/ontology": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Ontology
         * @description Needs, criteria and possible results, with their names. Use it for labels and filters.
         */
        get: operations["get_ontology"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/establishments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search Establishments
         * @description Published places in the visible area (the four edges), or near a position. Without both: every place.
         *
         *     Only places shown on the map, with the scores of their last confirmed audit. With a near position,
         *     the nearest come first and `distance_m` is filled. `min_score` applies to each chosen `need`, or to the
         *     overall score when no need is chosen. A `need` alone does not filter.
         */
        get: operations["search_establishments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/establishments/{establishment_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Establishment
         * @description Everything on the establishment page, except the list of reviews.
         */
        get: operations["get_establishment"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/establishments/{establishment_id}/reviews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Reviews
         * @description Newest first. Reviews hidden by an admin are left out.
         */
        get: operations["list_reviews"];
        put?: never;
        /**
         * Post Review
         * @description Sent as a form, because of the image. A review with bad words (`bad_words`) or a picture that does not belong
         *     in a public review (`image_refused`) is not saved. Otherwise it is visible at once. Every picture is looked at by
         *     an AI first: when it cannot answer, an image gets 503 `images_unavailable`, and a review without one still works.
         *
         *     The `access_` answers are optional. They only count in `accessibility_feedback` of the place, and are not shown with the
         *     review.
         *
         *     An account can post 10 reviews in 24 hours. More answer 429.
         */
        post: operations["post_review"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/establishments/{establishment_id}/reviews/{review_id}/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Report Review
         * @description Tells the admins that a review should not be there. It stays visible until one of them hides it.
         *
         *     A second report by the same account changes nothing and gets the same answer.
         */
        post: operations["report_review"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/review-images/{image_key}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Review Image
         * @description The address is in `image_url`. Answers 404 when the review is hidden.
         */
        get: operations["get_review_image"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/assistant/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Ask Assistant
         * @description Answers with text and, when useful, actions for the map. Open to everyone.
         *
         *     Saved only with a `conversation_id`, for the analysis of the admins, and never with who wrote it.
         */
        post: operations["ask_assistant"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/assistant/transcriptions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Transcribe
         * @description Speech to text. Tunisian is written in Arabic letters, and must be corrected by the person.
         */
        post: operations["transcribe"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/assistant/speech": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Speak
         * @description Text to speech, in the four languages. A sentence already read is answered at once, from a saved file.
         */
        post: operations["speak"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/establishments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Own Establishments
         * @description One business account can own several establishments. Oldest first.
         */
        get: operations["list_own_establishments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/establishments/{establishment_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Own Establishment */
        get: operations["get_own_establishment"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/opening-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send Opening Request
         * @description Creates the establishment, hidden from the map, and its opening request.
         */
        post: operations["send_opening_request"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/establishments/{establishment_id}/update-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send Update Request
         * @description Asks for a new visit. The current scores stay on the map until new ones are confirmed.
         *
         *     Answers 409 while another request is `pending`. The answer is the same at every stage.
         */
        post: operations["send_update_request"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Own Requests
         * @description Newest first, by sending date. A request stays `pending` until it is published or rejected.
         */
        get: operations["list_own_requests"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/requests/{request_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Own Request */
        get: operations["get_own_request"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/establishments/{establishment_id}/report": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Report
         * @description The latest published report. Answers 404 before the first publication.
         */
        get: operations["get_report"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/establishments/{establishment_id}/reviews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Own Reviews
         * @description The same reviews as the public list, newest first. Replying is not decided (Q-09).
         */
        get: operations["list_own_reviews"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/business/establishments/{establishment_id}/promo-codes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Promo Codes
         * @description All the codes of the establishment, expired ones included. Newest first.
         */
        get: operations["list_promo_codes"];
        put?: never;
        /**
         * Create Promo Code
         * @description The code is only displayed to users, on the map card and the page of the place (D-38). Nothing checks its use.
         */
        post: operations["create_promo_code"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/association/audits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Own Visits
         * @description The visits given to this member, latest first. Nothing about the owner of the place.
         */
        get: operations["list_own_visits"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/association/audits/{audit_id}/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start Own Visit
         * @description Starts the visit, on site. Calling it again returns the same audit.
         */
        post: operations["start_own_visit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/association/audits/{audit_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Audit As Association
         * @description The audit with its recorded evidence, what is missing, and its scores.
         */
        get: operations["get_audit_as_association"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/association/audits/{audit_id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Audit Messages As Association
         * @description The whole conversation, oldest first.
         */
        get: operations["list_audit_messages_as_association"];
        put?: never;
        /**
         * Send Audit Message As Association
         * @description Sends a message to the audit chatbot, and returns its answer with what it recorded.
         *
         *     Only while the visit is in progress. If the AI is unavailable (503), the message is kept and is read again
         *     with the next one. Send the same text again to get its answer, or record the criteria by hand.
         */
        post: operations["send_audit_message_as_association"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/association/audits/{audit_id}/evidence/{criterion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Save Evidence As Association
         * @description Records or corrects a criterion by hand, without the AI.
         *
         *     Possible from the start of the visit until the scores are confirmed. Changing a criterion after
         *     scores were suggested removes the reasons it makes wrong: ask for suggestions again, or write the reasons
         *     when confirming.
         */
        put: operations["save_evidence_as_association"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/association/audits/{audit_id}/suggested-scores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Suggest Scores As Association
         * @description Ends the visit and asks the AI for scores with reasons, from the recorded evidence only (D-31).
         *
         *     Criteria not recorded are named in the reasons. A need without any usable evidence gets no value. If the AI
         *     is unavailable (503), the visit still ends and the auditor can confirm scores chosen by hand. Can be called
         *     again until the scores are confirmed.
         */
        post: operations["suggest_scores_as_association"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Accounts
         * @description Newest first. `has_pending_request` keeps the accounts with a request that is not finished.
         */
        get: operations["list_accounts"];
        put?: never;
        /**
         * Create Association Account
         * @description Creates the account of one association member, who can then carry out the visits given to them.
         *
         *     The password is in this answer only. Give it to the person, and make a new one if it is lost.
         */
        post: operations["create_association_account"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/accounts/{account_id}/password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Renew Association Password
         * @description Replaces a lost password. Only for association members: the others choose their own.
         */
        post: operations["renew_association_password"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/accounts/{account_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Account */
        get: operations["get_account"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Requests
         * @description Newest first.
         */
        get: operations["list_requests"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/requests/{request_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Request */
        get: operations["get_request"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/requests/{request_id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Change Request Status
         * @description Plans the visit, which creates the audit, or rejects the request with a reason.
         *
         *     A visit can be planned only for a `pending` request. A request can be rejected until it is
         *     published or rejected. Anything else answers 409.
         */
        post: operations["change_request_status"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/audits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start Audit
         * @description Starts the visit planned for a request. Calling it again returns the same audit.
         *
         *     Any admin can carry out the visit: the one who starts it becomes its auditor. Answers 409 when no visit
         *     is planned, or when the request was rejected.
         */
        post: operations["start_audit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/audits/{audit_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Audit
         * @description The audit with its recorded evidence, what is missing, and its scores.
         */
        get: operations["get_audit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/audits/{audit_id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Audit Messages
         * @description The whole conversation, oldest first.
         */
        get: operations["list_audit_messages"];
        put?: never;
        /**
         * Send Audit Message
         * @description Sends a message to the audit chatbot, and returns its answer with what it recorded.
         *
         *     Only while the visit is in progress. If the AI is unavailable (503), the message is kept and is read again
         *     with the next one. Send the same text again to get its answer, or record the criteria by hand.
         */
        post: operations["send_audit_message"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/audits/{audit_id}/evidence/{criterion}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Save Evidence
         * @description Records or corrects a criterion by hand, without the AI.
         *
         *     Possible from the start of the visit until the scores are confirmed. Changing a criterion after
         *     scores were suggested removes the reasons it makes wrong: ask for suggestions again, or write the reasons
         *     when confirming.
         */
        put: operations["save_evidence"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/audits/{audit_id}/suggested-scores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Suggest Scores
         * @description Ends the visit and asks the AI for scores with reasons, from the recorded evidence only (D-31).
         *
         *     Criteria not recorded are named in the reasons. A need without any usable evidence gets no value. If the AI
         *     is unavailable (503), the visit still ends and the auditor can confirm scores chosen by hand. Can be called
         *     again until the scores are confirmed.
         */
        post: operations["suggest_scores"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/audits/{audit_id}/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Confirm Scores
         * @description Publishes the confirmed scores: the place appears on the map and the business gets its report.
         *
         *     Answers 409 before the end of the visit, or while one of the ten criteria is not recorded.
         */
        post: operations["confirm_scores"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reviews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Admin Reviews
         * @description Newest first. By default, only the visible reviews with a report that waits for a decision.
         */
        get: operations["list_admin_reviews"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reviews/{review_id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Moderate Review
         * @description Hides a review, or keeps it (`visible`, which also shows a hidden review again).
         *
         *     Both close the reports received so far. A hidden review no longer counts in the average.
         */
        post: operations["moderate_review"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reviews/{review_id}/image": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Admin Review Image
         * @description Also for a hidden review. The browser must send the login token, so an `<img>` address is not enough.
         */
        get: operations["get_admin_review_image"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/alerts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Alerts
         * @description The most urgent first, then the ones with the newest review. By default, only those not closed yet.
         */
        get: operations["list_alerts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/alerts/analyse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Analyse Reviews
         * @description Reads the reviews of every place again. Each new review is already analysed when it is posted.
         */
        post: operations["analyse_reviews"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/alerts/{alert_id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Change Alert
         * @description Follows the work on an alert. `resolved` and `dismissed` close it: only newer reviews can raise it again.
         *
         *     A closed alert cannot change (409). Nothing here changes a score or a review, or tells the business.
         */
        post: operations["change_alert"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/alerts/{alert_id}/visit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Request Visit
         * @description Asks for a new visit of the place. It is then planned like any other, from the requests.
         *
         *     The business does not see this request: it would give the undercover visit away. When a request of the place is
         *     already open, the alert is linked to it instead.
         */
        post: operations["request_visit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/chats/insights": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Chat Insights
         * @description Totals only. One message can name several needs.
         */
        get: operations["get_chat_insights"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/chats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Chat Records
         * @description Newest first. Nothing says who wrote a message.
         */
        get: operations["list_chat_records"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * AccessAnswer
         * @enum {string}
         */
        AccessAnswer: "yes" | "partly" | "no";
        /** AccountWithPassword */
        AccountWithPassword: {
            account: components["schemas"]["CurrentAccount"];
            /**
             * Password
             * @description Shown this one time. Only its hash is kept.
             */
            password: string;
        };
        /** AdminAccount */
        AdminAccount: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Display Name */
            display_name: string;
            role: components["schemas"]["Role"];
            language: components["schemas"]["Language"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /** Establishment Count */
            establishment_count: number;
            /** Pending Request Count */
            pending_request_count: number;
        };
        /** AdminAccountDetails */
        AdminAccountDetails: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Display Name */
            display_name: string;
            role: components["schemas"]["Role"];
            language: components["schemas"]["Language"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /** Establishment Count */
            establishment_count: number;
            /** Pending Request Count */
            pending_request_count: number;
            /** Establishments */
            establishments: components["schemas"]["AdminAccountEstablishment"][];
        };
        /** AdminAccountEstablishment */
        AdminAccountEstablishment: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Category
             * @description Free text for now: the list of categories is open (Q-12).
             */
            category: string;
            /** City */
            city: string;
            /** Visible On Map */
            visible_on_map: boolean;
            latest_request_status: components["schemas"]["RequestStatus"];
        };
        /** AdminEstablishment */
        AdminEstablishment: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Category
             * @description Free text for now: the list of categories is open (Q-12).
             */
            category: string;
            /** City */
            city: string;
            position: components["schemas"]["Position"];
            /** Address */
            address: string;
            /** Phone */
            phone: string | null;
            /** Description */
            description: string | null;
            /** Visible On Map */
            visible_on_map: boolean;
            /**
             * Owner Id
             * Format: uuid
             */
            owner_id: string;
        };
        /** AdminRequest */
        AdminRequest: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            establishment: components["schemas"]["EstablishmentName"];
            business: components["schemas"]["RequestBusiness"];
            type: components["schemas"]["RequestType"];
            status: components["schemas"]["RequestStatus"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
        };
        /** AdminRequestDetails */
        AdminRequestDetails: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            establishment: components["schemas"]["AdminEstablishment"];
            business: components["schemas"]["RequestBusiness"];
            type: components["schemas"]["RequestType"];
            status: components["schemas"]["RequestStatus"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
            /** Message */
            message: string | null;
            /** Rejection Reason */
            rejection_reason: string | null;
            /** Published At */
            published_at: string | null;
            /** @description Empty until a visit is planned. */
            audit: components["schemas"]["AuditSummary"] | null;
        };
        /** AdminReview */
        AdminReview: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Author Name */
            author_name: string;
            /** Stars */
            stars: number;
            /** Comment */
            comment: string | null;
            /**
             * Image Url
             * @description Path to add to the address of the API. It needs the login token, and also works for a hidden review.
             */
            image_url: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            establishment: components["schemas"]["EstablishmentName"];
            status: components["schemas"]["ReviewStatus"];
            /**
             * Reports
             * @description Oldest first.
             */
            reports: components["schemas"]["ReviewReport"][];
        };
        /** Alert */
        Alert: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            establishment: components["schemas"]["EstablishmentName"];
            /** @description Whom to contact. */
            business: components["schemas"]["RequestBusiness"];
            kind: components["schemas"]["AlertKind"];
            /** @description Empty for `rating_drop`. */
            issue: components["schemas"]["IssueCode"] | null;
            priority: components["schemas"]["AlertPriority"];
            status: components["schemas"]["AlertStatus"];
            facts: components["schemas"]["AlertFacts"];
            /**
             * Reviews
             * @description The feedback behind the alert, newest first.
             */
            reviews: components["schemas"]["AlertReview"][];
            /** Note */
            note: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Latest Review At
             * Format: date-time
             */
            latest_review_at: string;
            /** Closed At */
            closed_at: string | null;
            /**
             * Request Id
             * @description The new visit asked for because of this alert.
             */
            request_id: string | null;
        };
        /**
         * AlertChange
         * @example {
         *       "note": "Appel prévu demain.",
         *       "status": "investigating"
         *     }
         */
        AlertChange: {
            status: components["schemas"]["AlertStatus"];
            /**
             * Note
             * @description Replaces the note. Left out: the note stays.
             */
            note?: string | null;
        };
        /**
         * AlertFacts
         * @description The numbers that explain the alert.
         */
        AlertFacts: {
            /**
             * People
             * @description Different people behind it. For `rating_drop`: people who rated the place recently.
             */
            people: number;
            /**
             * Days
             * @description The period they were counted in, up to the last analysis.
             */
            days: number;
            /**
             * Contradicts
             * @description Criteria recorded as met by the last visit, that these reviews deny.
             * @default []
             */
            contradicts: components["schemas"]["CriterionCode"][];
            /** Recent Average */
            recent_average?: number | null;
            /** Previous Average */
            previous_average?: number | null;
            /** Previous Count */
            previous_count?: number | null;
            /**
             * Chance
             * @description `rating_drop` only: probability, from 0 to 1, of a drop this large by chance alone.
             */
            chance?: number | null;
        };
        /**
         * AlertFilter
         * @enum {string}
         */
        AlertFilter: "active" | "closed" | "all";
        /**
         * AlertKind
         * @enum {string}
         */
        AlertKind: "incident" | "recurring_issue" | "rating_drop";
        /**
         * AlertPriority
         * @enum {string}
         */
        AlertPriority: "critical" | "high" | "medium";
        /** AlertReview */
        AlertReview: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Author Name */
            author_name: string;
            /** Stars */
            stars: number;
            /** Comment */
            comment: string | null;
            /**
             * Excerpt
             * @description The sentence that names the problem, in the language of the review.
             */
            excerpt: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            status: components["schemas"]["ReviewStatus"];
        };
        /**
         * AlertStatus
         * @enum {string}
         */
        AlertStatus: "new" | "investigating" | "business_contacted" | "visit_requested" | "resolved" | "dismissed";
        /** AnalysisResult */
        AnalysisResult: {
            /** Places */
            places: number;
            /** New Alerts */
            new_alerts: number;
        };
        /**
         * AnswerSource
         * @description A published text behind the answer, so that anyone can check it.
         */
        AnswerSource: {
            /** @description `report`: our visit. `review`: one customer. `guidance`: how this map works. */
            type: components["schemas"]["ChunkSource"];
            /**
             * Title
             * @description Name of the place, or title of the explanation (in French).
             */
            title: string;
            /** Text */
            text: string;
            /**
             * Establishment Id
             * @description The place it is about. Empty for `guidance`.
             */
            establishment_id: string | null;
        };
        /**
         * AssistantQuestion
         * @example {
         *       "history": [],
         *       "language": "fr",
         *       "position": {
         *         "latitude": 36.8,
         *         "longitude": 10.18
         *       },
         *       "text": "Je cherche un café calme à Tunis"
         *     }
         */
        AssistantQuestion: {
            /** Text */
            text: string;
            /** @description Leave empty to let the assistant detect it. */
            language?: components["schemas"]["Language"] | null;
            /**
             * History
             * @description The last messages, for this answer only. They are not saved from here.
             * @default []
             */
            history: components["schemas"]["HistoryMessage"][];
            /** @description Only if the user allowed it. Not saved. */
            position?: components["schemas"]["Position"] | null;
            /**
             * Conversation Id
             * @description Any random id made by the app for the conversation. With it, the message and its answer are saved for the admins' analysis, without the account, the address or the position. Without it, nothing is saved.
             */
            conversation_id?: string | null;
            /**
             * Establishment Id
             * @description The place open on the screen, which "here" and "this place" then mean.
             */
            establishment_id?: string | null;
        };
        /** AssistantReply */
        AssistantReply: {
            message: components["schemas"]["ChatMessage"];
            /**
             * Actions
             * @description Run in order. Empty when the map does not change.
             */
            actions: (components["schemas"]["ShowPlaces"] | components["schemas"]["FocusPlace"] | components["schemas"]["MoveMap"] | components["schemas"]["SetFilters"] | components["schemas"]["Clear"])[];
            /** Places */
            places: components["schemas"]["RecommendedPlace"][];
            /**
             * Sources
             * @description Empty when the answer comes from the scores only.
             */
            sources: components["schemas"]["AnswerSource"][];
        };
        /** AuditDetails */
        AuditDetails: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Request Id
             * Format: uuid
             */
            request_id: string;
            status: components["schemas"]["AuditStatus"];
            auditor: components["schemas"]["Auditor"];
            /** Planned For */
            planned_for: string | null;
            /** Started At */
            started_at: string | null;
            /** Finished At */
            finished_at: string | null;
            /** Confirmed At */
            confirmed_at: string | null;
            establishment: components["schemas"]["EstablishmentName"];
            /** Evidence */
            evidence: components["schemas"]["Evidence"][];
            /**
             * Missing Criteria
             * @description Not recorded yet.
             */
            missing_criteria: components["schemas"]["CriterionCode"][];
            /** Scores */
            scores: components["schemas"]["SuggestedScore"][];
        };
        /**
         * AuditMessage
         * @description Same shape as the assistant's ChatMessage, with the auditor and the audit chatbot as authors.
         */
        AuditMessage: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            author: components["schemas"]["AuditMessageAuthor"];
            /** Text */
            text: string;
            language: components["schemas"]["Language"] | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /**
         * AuditMessageAuthor
         * @enum {string}
         */
        AuditMessageAuthor: "auditor" | "chatbot";
        /** AuditReply */
        AuditReply: {
            auditor_message: components["schemas"]["AuditMessage"];
            chatbot_message: components["schemas"]["AuditMessage"];
            /**
             * Recorded Evidence
             * @description Added or changed by this message.
             */
            recorded_evidence: components["schemas"]["Evidence"][];
            /** Missing Criteria */
            missing_criteria: components["schemas"]["CriterionCode"][];
            /**
             * Suggested Questions
             * @description To ask staff as an ordinary customer would.
             */
            suggested_questions: string[];
        };
        /**
         * AuditStatus
         * @enum {string}
         */
        AuditStatus: "planned" | "in_progress" | "awaiting_confirmation" | "confirmed";
        /** AuditSummary */
        AuditSummary: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Request Id
             * Format: uuid
             */
            request_id: string;
            status: components["schemas"]["AuditStatus"];
            auditor: components["schemas"]["Auditor"];
            /** Planned For */
            planned_for: string | null;
            /** Started At */
            started_at: string | null;
            /** Finished At */
            finished_at: string | null;
            /** Confirmed At */
            confirmed_at: string | null;
        };
        /** Auditor */
        Auditor: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Display Name */
            display_name: string;
        };
        /** Body_post_review */
        Body_post_review: {
            /** Stars */
            stars: number;
            /** Comment */
            comment?: string | null;
            access_mobility?: components["schemas"]["AccessAnswer"] | null;
            access_vision?: components["schemas"]["AccessAnswer"] | null;
            access_hearing?: components["schemas"]["AccessAnswer"] | null;
            /**
             * Image
             * @description JPEG, PNG or WebP, 10 MB at most. Location and device details are removed.
             */
            image?: string | null;
        };
        /** Body_transcribe */
        Body_transcribe: {
            /**
             * Audio
             * Format: binary
             * @description A short recording. It is not kept.
             */
            audio: string;
            /** @description Leave empty to detect it. */
            language?: components["schemas"]["Language"] | null;
        };
        /** BusinessEstablishment */
        BusinessEstablishment: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Category
             * @description Free text for now: the list of categories is open (Q-12).
             */
            category: string;
            /** City */
            city: string;
            position: components["schemas"]["Position"];
            /** Address */
            address: string;
            /** Phone */
            phone: string | null;
            /** Description */
            description: string | null;
            /** Visible On Map */
            visible_on_map: boolean;
            /** @description Empty until the first scores are published. */
            scores: components["schemas"]["ScoreSet"] | null;
        };
        /**
         * BusinessReport
         * @description The published result of a request. It never says who visited, what was written, or when.
         */
        BusinessReport: {
            /**
             * Request Id
             * Format: uuid
             */
            request_id: string;
            request_type: components["schemas"]["RequestType"];
            establishment: components["schemas"]["EstablishmentName"];
            /**
             * Published On
             * Format: date
             * @description Publication date, not the visit date.
             */
            published_on: string;
            /** Scores */
            scores: components["schemas"]["ReportScore"][];
            /** Criteria */
            criteria: components["schemas"]["CriterionFinding"][];
        };
        /**
         * BusinessRequest
         * @description A request as its business sees it. Nothing changes when a visit is planned or done.
         */
        BusinessRequest: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            establishment: components["schemas"]["EstablishmentName"];
            type: components["schemas"]["RequestType"];
            status: components["schemas"]["BusinessRequestStatus"];
            /** Message */
            message: string | null;
            /** Rejection Reason */
            rejection_reason: string | null;
            /**
             * Sent On
             * Format: date
             */
            sent_on: string;
            /** Published On */
            published_on: string | null;
        };
        /**
         * BusinessRequestStatus
         * @description What a business sees. A request stays "pending" until it is published or rejected (D-30).
         *
         *     Any other change would warn the business that an undercover visit is coming.
         * @enum {string}
         */
        BusinessRequestStatus: "pending" | "published" | "rejected";
        /** ChatInsights */
        ChatInsights: {
            /** Days */
            days: number;
            /** Messages */
            messages: number;
            /** Conversations */
            conversations: number;
            /**
             * Unanswered
             * @description The AI did not answer these. The app answered from the places, or said it did not know.
             */
            unanswered: number;
            /** Needs */
            needs: components["schemas"]["Count"][];
            /** Topics */
            topics: components["schemas"]["Count"][];
            /** Categories */
            categories: components["schemas"]["Count"][];
            /** Cities */
            cities: components["schemas"]["Count"][];
            /** Languages */
            languages: components["schemas"]["Count"][];
            /**
             * Per Day
             * @description Days without a message are left out.
             */
            per_day: components["schemas"]["DayCount"][];
        };
        /**
         * ChatMessage
         * @description The message format of the user assistant. The audit chatbot uses the same shape (AuditMessage).
         */
        ChatMessage: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Author
             * @enum {string}
             */
            author: "user" | "assistant";
            /** Text */
            text: string;
            language: components["schemas"]["Language"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** ChatRecord */
        ChatRecord: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Conversation Id
             * Format: uuid
             */
            conversation_id: string;
            /**
             * Question
             * @description Without emails, phone numbers, links and the name given by the person.
             */
            question: string;
            /** Answer */
            answer: string | null;
            language: components["schemas"]["Language"] | null;
            /** Needs */
            needs: components["schemas"]["VisitorNeed"][];
            /** Category */
            category: string | null;
            /** City */
            city: string | null;
            topic: components["schemas"]["ChatTopic"];
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /**
         * ChatTopic
         * @description What a message to the assistant is about (app/insights).
         * @enum {string}
         */
        ChatTopic: "search" | "compare" | "practical" | "review" | "app" | "greeting" | "other";
        /**
         * ChunkSource
         * @enum {string}
         */
        ChunkSource: "report" | "review" | "guidance";
        /**
         * Clear
         * @description Return to the normal map.
         */
        Clear: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "clear";
        };
        /**
         * Count
         * @description `name` is a code (need, subject, language, type of place) or a region. Most frequent first.
         */
        Count: {
            /** Name */
            name: string;
            /** Count */
            count: number;
        };
        /** Criterion */
        Criterion: {
            /**
             * Names
             * @description By language. A language can be missing: fall back to French.
             */
            names: {
                [key: string]: components["schemas"]["Name"];
            };
            code: components["schemas"]["CriterionCode"];
            /** Needs */
            needs: components["schemas"]["NeedCode"][];
            /**
             * Results
             * @description The results that can be recorded for this criterion.
             */
            results: components["schemas"]["ResultCode"][];
        };
        /**
         * CriterionCode
         * @enum {string}
         */
        CriterionCode: "wheelchair_ramps" | "table_height" | "spacing" | "toilet_passage" | "sign_language" | "written_communication" | "visual_alerts" | "braille_menu" | "ambiance" | "animal_friendly";
        /**
         * CriterionFinding
         * @description What was found for one criterion, as shown to users and businesses.
         */
        CriterionFinding: {
            criterion: components["schemas"]["CriterionCode"];
            /** Needs */
            needs: components["schemas"]["NeedCode"][];
            result: components["schemas"]["ResultCode"];
            /** Note */
            note: string | null;
            /**
             * Details
             * @description Extra facts, such as {"service_dogs_accepted": true}.
             */
            details: {
                [key: string]: boolean | number | string;
            };
        };
        /** CurrentAccount */
        CurrentAccount: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Display Name */
            display_name: string;
            role: components["schemas"]["Role"];
            language: components["schemas"]["Language"];
        };
        /** DayCount */
        DayCount: {
            /**
             * Day
             * Format: date
             */
            day: string;
            /** Count */
            count: number;
        };
        /** ErrorResponse */
        ErrorResponse: {
            /**
             * Code
             * @description Stable code the interface can test. Do not test the message.
             */
            code: string;
            /**
             * Message
             * @description Explanation in English, for developers. Interfaces show their own text.
             */
            message: string;
            /**
             * Fields
             * @description The invalid fields, when there are any.
             * @default []
             */
            fields: components["schemas"]["FieldError"][];
        };
        /** EstablishmentDetails */
        EstablishmentDetails: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Category
             * @description Free text for now: the list of categories is open (Q-12).
             */
            category: string;
            /** City */
            city: string;
            position: components["schemas"]["Position"];
            scores: components["schemas"]["ScoreSet"];
            /**
             * Is Sample
             * @description True for demo data. Must be visible to the user.
             */
            is_sample: boolean;
            /**
             * Distance M
             * @description Metres from the near position, rounded. Empty when the search has no near position.
             */
            distance_m: number | null;
            /**
             * Promo Codes
             * @description Codes valid today, to display as they are.
             */
            promo_codes: components["schemas"]["PromoCode"][];
            /** Description */
            description: string | null;
            /** Address */
            address: string;
            /** Phone */
            phone: string | null;
            /** Criteria */
            criteria: components["schemas"]["CriterionFinding"][];
            /** Review Count */
            review_count: number;
            /**
             * Average Stars
             * @description Empty when there is no review. Separate from the scores.
             */
            average_stars: number | null;
            accessibility_feedback: components["schemas"]["VisitorFeedback"];
            /**
             * Verified By
             * @description Who checked the place on site: an authorised association or the Incluvia team. Never a name (D-06).
             */
            verified_by?: ("association" | "incluvia") | null;
        };
        /** EstablishmentName */
        EstablishmentName: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Category
             * @description Free text for now: the list of categories is open (Q-12).
             */
            category: string;
            /** City */
            city: string;
        };
        /** Evidence */
        Evidence: {
            criterion: components["schemas"]["CriterionCode"];
            /** Needs */
            needs: components["schemas"]["NeedCode"][];
            result: components["schemas"]["ResultCode"];
            /** Note */
            note: string | null;
            /**
             * Details
             * @description Extra facts, such as {"service_dogs_accepted": true}.
             */
            details: {
                [key: string]: boolean | number | string;
            };
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Source Message Id
             * @description The message it was taken from, if any.
             */
            source_message_id: string | null;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
        };
        /**
         * EvidenceChange
         * @description Records or corrects one criterion by hand. Also works when the AI is unavailable.
         * @example {
         *       "details": {
         *         "service_dogs_accepted": true
         *       },
         *       "note": "Les animaux et les chiens d'assistance sont acceptés.",
         *       "result": "met"
         *     }
         */
        EvidenceChange: {
            result: components["schemas"]["ResultCode"];
            /**
             * Note
             * @description Shown in the report: do not say who visited or when.
             */
            note?: string | null;
            /**
             * Details
             * @default {}
             */
            details: {
                [key: string]: boolean | number | string;
            };
        };
        /** FieldError */
        FieldError: {
            /** Field */
            field: string;
            /** Message */
            message: string;
        };
        /**
         * FocusPlace
         * @description Move to a place and open its page.
         */
        FocusPlace: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "focus_place";
            /**
             * Establishment Id
             * Format: uuid
             */
            establishment_id: string;
        };
        /** Health */
        Health: {
            /**
             * Status
             * @enum {string}
             */
            status: "ok" | "error";
            /**
             * Database
             * @enum {string}
             */
            database: "ok" | "unavailable";
            /**
             * Ai Configured
             * @description Whether an AI key is set. The status stays ok without it.
             */
            ai_configured: boolean;
        };
        /** HistoryMessage */
        HistoryMessage: {
            /**
             * Author
             * @enum {string}
             */
            author: "user" | "assistant";
            /** Text */
            text: string;
        };
        /**
         * IssueCode
         * @description What reviews complain about (app/monitoring). The last five are incidents: one review is enough.
         * @enum {string}
         */
        IssueCode: "entrance" | "circulation" | "toilets" | "equipment" | "communication" | "information" | "staff" | "injury" | "refused_entry" | "trapped" | "discrimination" | "unsafe";
        /**
         * Language
         * @enum {string}
         */
        Language: "fr" | "ar" | "en" | "aeb-Arab" | "aeb-Latn";
        /**
         * LogIn
         * @example {
         *       "email": "cafe@example.com",
         *       "password": "a-long-password"
         *     }
         */
        LogIn: {
            /**
             * Email
             * Format: email
             */
            email: string;
            /**
             * Password
             * Format: password
             */
            password: string;
        };
        /**
         * MapEstablishment
         * @description A published place, with what the map needs to draw it.
         */
        MapEstablishment: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /**
             * Category
             * @description Free text for now: the list of categories is open (Q-12).
             */
            category: string;
            /** City */
            city: string;
            position: components["schemas"]["Position"];
            scores: components["schemas"]["ScoreSet"];
            /**
             * Is Sample
             * @description True for demo data. Must be visible to the user.
             */
            is_sample: boolean;
            /**
             * Distance M
             * @description Metres from the near position, rounded. Empty when the search has no near position.
             */
            distance_m: number | null;
            /**
             * Promo Codes
             * @description Codes valid today, to display as they are.
             */
            promo_codes: components["schemas"]["PromoCode"][];
        };
        /**
         * MoveMap
         * @description Go to a city or area.
         */
        MoveMap: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "move_map";
            /**
             * Label
             * @description Name of the city or area, to tell the user where the map went.
             */
            label: string;
            center: components["schemas"]["Position"];
            /** Zoom */
            zoom: number;
        };
        /** Name */
        Name: {
            /** Text */
            text: string;
            /**
             * Needs Review
             * @description True until a person has checked the translation.
             */
            needs_review: boolean;
        };
        /** Need */
        Need: {
            /**
             * Names
             * @description By language. A language can be missing: fall back to French.
             */
            names: {
                [key: string]: components["schemas"]["Name"];
            };
            code: components["schemas"]["NeedCode"];
        };
        /**
         * NeedCode
         * @enum {string}
         */
        NeedCode: "mobility" | "sensory" | "vision" | "hearing";
        /**
         * NewAssociationAccount
         * @description For one member of an association. The API chooses the password.
         * @example {
         *       "display_name": "Membre Exemple",
         *       "email": "membre@example.com"
         *     }
         */
        NewAssociationAccount: {
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Display Name */
            display_name: string;
            /** @default fr */
            language: components["schemas"]["Language"];
        };
        /**
         * NewAuditMessage
         * @example {
         *       "language": "fr",
         *       "text": "Il y a une rampe à l'entrée, elle est large."
         *     }
         */
        NewAuditMessage: {
            /** Text */
            text: string;
            /** @description Leave empty to let the AI detect it. */
            language?: components["schemas"]["Language"] | null;
        };
        /** NewEstablishment */
        NewEstablishment: {
            /** Name */
            name: string;
            /** Category */
            category: string;
            /** Description */
            description?: string | null;
            /** Address */
            address: string;
            /** City */
            city: string;
            /** Phone */
            phone?: string | null;
            position: components["schemas"]["Position"];
        };
        /**
         * NewPromoCode
         * @example {
         *       "code": "BIENVENUE10",
         *       "description": "10 % sur les boissons chaudes.",
         *       "valid_from": "2026-12-15",
         *       "valid_until": "2027-01-31"
         *     }
         */
        NewPromoCode: {
            /** Code */
            code: string;
            /** Description */
            description: string;
            /** Valid From */
            valid_from?: string | null;
            /** Valid Until */
            valid_until?: string | null;
        };
        /**
         * NewReviewReport
         * @example {
         *       "reason": "Ce commentaire donne le nom d'un employé."
         *     }
         */
        NewReviewReport: {
            /**
             * Reason
             * @description Read by the admins only.
             */
            reason: string;
        };
        /** Ontology */
        Ontology: {
            /** Needs */
            needs: components["schemas"]["Need"][];
            /** Criteria */
            criteria: components["schemas"]["Criterion"][];
            /** Results */
            results: components["schemas"]["Result"][];
        };
        /**
         * OpeningRequest
         * @example {
         *       "establishment": {
         *         "address": "1 rue de l'Exemple",
         *         "category": "cafe",
         *         "city": "Tunis",
         *         "description": "Café avec terrasse.",
         *         "name": "Café Exemple",
         *         "position": {
         *           "latitude": 36.8065,
         *           "longitude": 10.1815
         *         }
         *       },
         *       "message": "Nous avons installé une rampe cette année."
         *     }
         */
        OpeningRequest: {
            establishment: components["schemas"]["NewEstablishment"];
            /** Message */
            message?: string | null;
        };
        /**
         * OwnVisit
         * @description A visit as the association member who carries it out sees it, before opening it.
         */
        OwnVisit: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            status: components["schemas"]["AuditStatus"];
            /** Planned For */
            planned_for: string | null;
            /** Finished At */
            finished_at: string | null;
            request_type: components["schemas"]["RequestType"];
            /**
             * Business Message
             * @description What the business declares. To check, never evidence.
             */
            business_message: string | null;
            /** Address */
            address: string;
            establishment: components["schemas"]["EstablishmentName"];
        };
        /** Page[AdminAccount] */
        Page_AdminAccount_: {
            /** Items */
            items: components["schemas"]["AdminAccount"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Page[AdminRequest] */
        Page_AdminRequest_: {
            /** Items */
            items: components["schemas"]["AdminRequest"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Page[AdminReview] */
        Page_AdminReview_: {
            /** Items */
            items: components["schemas"]["AdminReview"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Page[Alert] */
        Page_Alert_: {
            /** Items */
            items: components["schemas"]["Alert"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Page[BusinessRequest] */
        Page_BusinessRequest_: {
            /** Items */
            items: components["schemas"]["BusinessRequest"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Page[ChatRecord] */
        Page_ChatRecord_: {
            /** Items */
            items: components["schemas"]["ChatRecord"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Page[Review] */
        Page_Review_: {
            /** Items */
            items: components["schemas"]["Review"][];
            /**
             * Total
             * @description Number of items on all pages.
             */
            total: number;
        };
        /** Position */
        Position: {
            /** Longitude */
            longitude: number;
            /** Latitude */
            latitude: number;
        };
        /** PromoCode */
        PromoCode: {
            /** Code */
            code: string;
            /** Description */
            description: string;
            /** Valid From */
            valid_from?: string | null;
            /** Valid Until */
            valid_until?: string | null;
            /**
             * Id
             * Format: uuid
             */
            id: string;
        };
        /**
         * RecommendedPlace
         * @description A place behind the answer, so that the same information is available without the map.
         */
        RecommendedPlace: {
            establishment: components["schemas"]["MapEstablishment"];
            /** Reasons */
            reasons: string[];
            /**
             * Barriers
             * @description Serious barriers for the stated need. Always show them.
             */
            barriers: string[];
        };
        /** ReportScore */
        ReportScore: {
            /** Area */
            area: "overall" | components["schemas"]["NeedCode"];
            /**
             * Value
             * @description Out of 10, higher is better.
             */
            value: number;
            /** Reason */
            reason: string | null;
        };
        /** ReportedProblem */
        ReportedProblem: {
            issue: components["schemas"]["IssueCode"];
            /** People */
            people: number;
        };
        /** RequestBusiness */
        RequestBusiness: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Display Name */
            display_name: string;
            /**
             * Email
             * Format: email
             */
            email: string;
        };
        /**
         * RequestStatus
         * @enum {string}
         */
        RequestStatus: "pending" | "visit_planned" | "visited" | "published" | "rejected";
        /**
         * RequestType
         * @enum {string}
         */
        RequestType: "opening" | "update";
        /** Result */
        Result: {
            /**
             * Names
             * @description By language. A language can be missing: fall back to French.
             */
            names: {
                [key: string]: components["schemas"]["Name"];
            };
            code: components["schemas"]["ResultCode"];
        };
        /**
         * ResultCode
         * @enum {string}
         */
        ResultCode: "met" | "partly_met" | "not_met" | "not_applicable";
        /** Review */
        Review: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Author Name */
            author_name: string;
            /** Stars */
            stars: number;
            /** Comment */
            comment: string | null;
            /**
             * Image Url
             * @description Path to add to the address of the API. Always a JPEG.
             */
            image_url: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /**
         * ReviewDecision
         * @example {
         *       "status": "hidden"
         *     }
         */
        ReviewDecision: {
            status: components["schemas"]["ReviewStatus"];
        };
        /**
         * ReviewFilter
         * @enum {string}
         */
        ReviewFilter: "reported" | "hidden" | "all";
        /**
         * ReviewReport
         * @description Who sent it is not shown.
         */
        ReviewReport: {
            /** Reason */
            reason: string;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Handled
             * @description True once an admin has hidden or kept the review after this report.
             */
            handled: boolean;
        };
        /**
         * ReviewStatus
         * @enum {string}
         */
        ReviewStatus: "visible" | "hidden";
        /**
         * Role
         * @enum {string}
         */
        Role: "user" | "business" | "association" | "admin";
        /**
         * ScoreConfirmation
         * @description The five scores chosen by the auditor, changed or not. Confirming publishes the place.
         * @example {
         *       "scores": {
         *         "hearing": 7.5,
         *         "mobility": 8,
         *         "overall": 7,
         *         "sensory": 6.5,
         *         "vision": 5
         *       }
         *     }
         */
        ScoreConfirmation: {
            scores: components["schemas"]["ScoreSet"];
            /** @description Optional. Replaces reasons shown in the report: do not say who visited or when. A reason that is left out keeps the AI's text. */
            reasons?: components["schemas"]["ScoreReasons"] | null;
        };
        /**
         * ScoreReasons
         * @description Only the reasons to replace. An empty text or null removes a reason.
         */
        ScoreReasons: {
            /** Overall */
            overall?: string | null;
            /** Mobility */
            mobility?: string | null;
            /** Sensory */
            sensory?: string | null;
            /** Vision */
            vision?: string | null;
            /** Hearing */
            hearing?: string | null;
        };
        /**
         * ScoreSet
         * @description The five confirmed scores. Always show the overall score together with the four others.
         */
        ScoreSet: {
            /**
             * Overall
             * @description Out of 10, higher is better.
             */
            overall: number;
            /**
             * Mobility
             * @description Out of 10, higher is better.
             */
            mobility: number;
            /**
             * Sensory
             * @description Out of 10, higher is better.
             */
            sensory: number;
            /**
             * Vision
             * @description Out of 10, higher is better.
             */
            vision: number;
            /**
             * Hearing
             * @description Out of 10, higher is better.
             */
            hearing: number;
        };
        /** Session */
        Session: {
            /**
             * Access Token
             * @description Send it as `Authorization: Bearer <token>`.
             */
            access_token: string;
            /**
             * Token Type
             * @constant
             */
            token_type: "bearer";
            account: components["schemas"]["CurrentAccount"];
        };
        /**
         * SetFilters
         * @description Show only places matching these needs or criteria. Replaces the filters already set.
         */
        SetFilters: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "set_filters";
            /** Needs */
            needs: components["schemas"]["NeedCode"][];
            /** Criteria */
            criteria: components["schemas"]["CriterionCode"][];
            /** Min Score */
            min_score: number | null;
        };
        /**
         * ShowPlaces
         * @description Highlight a list of places.
         */
        ShowPlaces: {
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "show_places";
            /** Establishment Ids */
            establishment_ids: string[];
        };
        /**
         * SignUp
         * @example {
         *       "display_name": "Café Exemple",
         *       "email": "cafe@example.com",
         *       "language": "fr",
         *       "password": "a-long-password",
         *       "role": "business"
         *     }
         */
        SignUp: {
            /**
             * Email
             * Format: email
             */
            email: string;
            /**
             * Password
             * Format: password
             */
            password: string;
            /**
             * Display Name
             * @description Shown next to the person's reviews.
             */
            display_name: string;
            /**
             * Role
             * @description Admin accounts cannot be created here.
             * @enum {string}
             */
            role: "user" | "business";
            /** @default fr */
            language: components["schemas"]["Language"];
        };
        /**
         * SpeechRequest
         * @example {
         *       "language": "fr",
         *       "text": "Voici un café calme à Tunis."
         *     }
         */
        SpeechRequest: {
            /** Text */
            text: string;
            language: components["schemas"]["Language"];
        };
        /**
         * StartAudit
         * @example {
         *       "request_id": "30000000-0000-4000-8000-000000000001"
         *     }
         */
        StartAudit: {
            /**
             * Request Id
             * Format: uuid
             */
            request_id: string;
        };
        /**
         * StatusChange
         * @description Plan a visit, or reject the request. `visited` and `published` are set by the audit routes.
         * @example {
         *       "planned_for": "2026-12-20T10:00:00Z",
         *       "status": "visit_planned"
         *     }
         * @example {
         *       "rejection_reason": "L'adresse indiquée n'existe pas.",
         *       "status": "rejected"
         *     }
         */
        StatusChange: {
            /**
             * Status
             * @enum {string}
             */
            status: "visit_planned" | "rejected";
            /**
             * Auditor Id
             * @description The admin or association member who visits. Default: yourself.
             */
            auditor_id?: string | null;
            /** Planned For */
            planned_for?: string | null;
            /**
             * Rejection Reason
             * @description Required to reject. The business can read it.
             */
            rejection_reason?: string | null;
        };
        /** SuggestedScore */
        SuggestedScore: {
            /** Area */
            area: "overall" | components["schemas"]["NeedCode"];
            /**
             * Suggested Value
             * @description Empty when the AI has made no suggestion.
             */
            suggested_value: number | null;
            /**
             * Confirmed Value
             * @description Empty until the auditor confirms.
             */
            confirmed_value: number | null;
            /** Reason */
            reason: string | null;
            /**
             * Criteria
             * @description The recorded criteria behind the score.
             */
            criteria: components["schemas"]["CriterionCode"][];
        };
        /** Transcription */
        Transcription: {
            /**
             * Text
             * @description Show it to the user, who can correct it before sending.
             */
            text: string;
            language: components["schemas"]["Language"];
        };
        /**
         * UpdateRequest
         * @example {
         *       "services_added": "Menu en braille disponible depuis cette semaine."
         *     }
         */
        UpdateRequest: {
            /** Services Added */
            services_added: string;
        };
        /**
         * VisitorFeedback
         * @description What visitors say about the accessibility. Separate from the scores of the visit and from the stars.
         */
        VisitorFeedback: {
            /**
             * Scores
             * @description One for each need. They are never averaged together.
             */
            scores: components["schemas"]["VisitorScore"][];
            /**
             * Problems
             * @description Found in the comments of several people. Newest first.
             */
            problems: components["schemas"]["ReportedProblem"][];
        };
        /**
         * VisitorNeed
         * @description The needs that a visitor can speak about in a review.
         * @enum {string}
         */
        VisitorNeed: "mobility" | "vision" | "hearing";
        /** VisitorScore */
        VisitorScore: {
            need: components["schemas"]["VisitorNeed"];
            /**
             * Score
             * @description Empty until three people have answered.
             */
            score: number | null;
            /**
             * People
             * @description How many different people answered in the last year.
             */
            people: number;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    get_health: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "ok",
                     *       "database": "ok",
                     *       "ai_configured": false
                     *     }
                     */
                    "application/json": components["schemas"]["Health"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "error",
                     *       "database": "unavailable",
                     *       "ai_configured": false
                     *     }
                     */
                    "application/json": components["schemas"]["Health"];
                };
            };
        };
    };
    sign_up: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignUp"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "access_token": "example-token",
                     *       "token_type": "bearer",
                     *       "account": {
                     *         "id": "10000000-0000-4000-8000-000000000001",
                     *         "email": "cafe@example.com",
                     *         "display_name": "Café Exemple",
                     *         "role": "business",
                     *         "language": "fr"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["Session"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    log_in: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LogIn"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "access_token": "example-token",
                     *       "token_type": "bearer",
                     *       "account": {
                     *         "id": "10000000-0000-4000-8000-000000000001",
                     *         "email": "cafe@example.com",
                     *         "display_name": "Café Exemple",
                     *         "role": "business",
                     *         "language": "fr"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["Session"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_current_account: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "10000000-0000-4000-8000-000000000001",
                     *       "email": "cafe@example.com",
                     *       "display_name": "Café Exemple",
                     *       "role": "business",
                     *       "language": "fr"
                     *     }
                     */
                    "application/json": components["schemas"]["CurrentAccount"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_ontology: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "needs": [
                     *         {
                     *           "code": "mobility",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Mobilité / fauteuil roulant",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Mobility / wheelchair",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "الحركة / الكرسي المتحرك",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         },
                     *         {
                     *           "code": "sensory",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Autisme / sensoriel",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Autism / sensory",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "التوحد / الحساسية الحسية",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         },
                     *         {
                     *           "code": "vision",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Cécité / malvoyance",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Blind / low vision",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "كف البصر / ضعف البصر",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         },
                     *         {
                     *           "code": "hearing",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Surdité / malentendance",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Deaf / hard of hearing",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "الصمم / ضعف السمع",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         }
                     *       ],
                     *       "criteria": [
                     *         {
                     *           "code": "wheelchair_ramps",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Rampes pour fauteuil roulant",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Wheelchair ramps",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "منحدرات للكراسي المتحركة",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "table_height",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Hauteur des tables",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Table height",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "ارتفاع الطاولات",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "spacing",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Espace de circulation",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Spacing",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "المساحة المتاحة للتنقل",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "mobility",
                     *             "vision"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "toilet_passage",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Accès aux toilettes",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Toilet passage",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "الممر إلى المراحيض",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "sign_language",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Langue des signes",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Sign language",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "لغة الإشارة",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "written_communication",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Communication écrite",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Written communication",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "التواصل الكتابي",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "visual_alerts",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Alertes visuelles",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Visual alerts",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "التنبيهات المرئية",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "braille_menu",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Menu en braille",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Braille menu",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "قائمة طعام بطريقة برايل",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "vision"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "ambiance",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Ambiance",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Ambiance",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "الأجواء",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "sensory"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         },
                     *         {
                     *           "code": "animal_friendly",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Animaux acceptés",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Animal friendly",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "الترحيب بالحيوانات",
                     *               "needs_review": true
                     *             }
                     *           },
                     *           "needs": [
                     *             "sensory",
                     *             "vision"
                     *           ],
                     *           "results": [
                     *             "met",
                     *             "partly_met",
                     *             "not_met",
                     *             "not_applicable"
                     *           ]
                     *         }
                     *       ],
                     *       "results": [
                     *         {
                     *           "code": "met",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Adapté",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Suitable",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "ملائم",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         },
                     *         {
                     *           "code": "partly_met",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Partiellement adapté",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Partly suitable",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "ملائم جزئيا",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         },
                     *         {
                     *           "code": "not_met",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Non adapté",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Not suitable",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "غير ملائم",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         },
                     *         {
                     *           "code": "not_applicable",
                     *           "names": {
                     *             "fr": {
                     *               "text": "Non applicable",
                     *               "needs_review": false
                     *             },
                     *             "en": {
                     *               "text": "Not applicable",
                     *               "needs_review": false
                     *             },
                     *             "ar": {
                     *               "text": "لا ينطبق",
                     *               "needs_review": true
                     *             }
                     *           }
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["Ontology"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    search_establishments: {
        parameters: {
            query?: {
                west?: number | null;
                south?: number | null;
                east?: number | null;
                north?: number | null;
                near_longitude?: number | null;
                near_latitude?: number | null;
                /** @description Used only with a near position. */
                radius_m?: number;
                need?: components["schemas"]["NeedCode"][];
                /** @description Minimum score for each chosen need, or overall if no need is chosen. */
                min_score?: number | null;
                /** @description Keep places where these are `met`. */
                criterion?: components["schemas"]["CriterionCode"][];
                category?: string | null;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis",
                     *         "position": {
                     *           "longitude": 10.1815,
                     *           "latitude": 36.8065
                     *         },
                     *         "scores": {
                     *           "overall": 7,
                     *           "mobility": 8,
                     *           "sensory": 6.5,
                     *           "vision": 5,
                     *           "hearing": 7.5
                     *         },
                     *         "is_sample": true,
                     *         "distance_m": null,
                     *         "promo_codes": [
                     *           {
                     *             "id": "60000000-0000-4000-8000-000000000001",
                     *             "code": "BIENVENUE10",
                     *             "description": "10 % sur les boissons chaudes.",
                     *             "valid_from": "2026-12-01",
                     *             "valid_until": "2027-01-31"
                     *           }
                     *         ]
                     *       },
                     *       {
                     *         "id": "20000000-0000-4000-8000-000000000002",
                     *         "name": "Restaurant Modèle",
                     *         "category": "restaurant",
                     *         "city": "Sousse",
                     *         "position": {
                     *           "longitude": 10.6411,
                     *           "latitude": 35.8256
                     *         },
                     *         "scores": {
                     *           "overall": 5.5,
                     *           "mobility": 3,
                     *           "sensory": 7,
                     *           "vision": 6,
                     *           "hearing": 6
                     *         },
                     *         "is_sample": true,
                     *         "distance_m": null,
                     *         "promo_codes": []
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["MapEstablishment"][];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_establishment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "20000000-0000-4000-8000-000000000001",
                     *       "name": "Café Exemple",
                     *       "category": "cafe",
                     *       "city": "Tunis",
                     *       "position": {
                     *         "longitude": 10.1815,
                     *         "latitude": 36.8065
                     *       },
                     *       "scores": {
                     *         "overall": 7,
                     *         "mobility": 8,
                     *         "sensory": 6.5,
                     *         "vision": 5,
                     *         "hearing": 7.5
                     *       },
                     *       "is_sample": true,
                     *       "distance_m": null,
                     *       "promo_codes": [
                     *         {
                     *           "id": "60000000-0000-4000-8000-000000000001",
                     *           "code": "BIENVENUE10",
                     *           "description": "10 % sur les boissons chaudes.",
                     *           "valid_from": "2026-12-01",
                     *           "valid_until": "2027-01-31"
                     *         }
                     *       ],
                     *       "address": "1 rue de l'Exemple",
                     *       "phone": null,
                     *       "description": "Café avec terrasse.",
                     *       "criteria": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "table_height",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Plusieurs tables basses en salle.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "spacing",
                     *           "needs": [
                     *             "mobility",
                     *             "vision"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Passage étroit près du comptoir.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "toilet_passage",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": null,
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "sign_language",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "not_met",
                     *           "note": null,
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "written_communication",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "met",
                     *           "note": "Le personnel répond par écrit sur demande.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "visual_alerts",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Les commandes s'affichent sur un écran.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "braille_menu",
                     *           "needs": [
                     *             "vision"
                     *           ],
                     *           "result": "not_met",
                     *           "note": "Pas de menu en braille.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "ambiance",
                     *           "needs": [
                     *             "sensory"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Calme le matin, bruyant à midi.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "animal_friendly",
                     *           "needs": [
                     *             "sensory",
                     *             "vision"
                     *           ],
                     *           "result": "met",
                     *           "note": "Chiens d'assistance acceptés.",
                     *           "details": {
                     *             "service_dogs_accepted": true
                     *           }
                     *         }
                     *       ],
                     *       "review_count": 1,
                     *       "average_stars": 4,
                     *       "verified_by": "association",
                     *       "accessibility_feedback": {
                     *         "scores": [
                     *           {
                     *             "need": "mobility",
                     *             "score": 8.3,
                     *             "people": 3
                     *           },
                     *           {
                     *             "need": "vision",
                     *             "score": null,
                     *             "people": 1
                     *           },
                     *           {
                     *             "need": "hearing",
                     *             "score": null,
                     *             "people": 0
                     *           }
                     *         ],
                     *         "problems": [
                     *           {
                     *             "issue": "toilets",
                     *             "people": 2
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["EstablishmentDetails"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_reviews: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "70000000-0000-4000-8000-000000000001",
                     *           "author_name": "Amal",
                     *           "stars": 4,
                     *           "comment": "Accueil patient et entrée facile en fauteuil.",
                     *           "image_url": null,
                     *           "created_at": "2026-12-11T14:30:00Z"
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_Review_"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    post_review: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_post_review"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "70000000-0000-4000-8000-000000000001",
                     *       "author_name": "Amal",
                     *       "stars": 4,
                     *       "comment": "Accueil patient et entrée facile en fauteuil.",
                     *       "image_url": null,
                     *       "created_at": "2026-12-11T14:30:00Z"
                     *     }
                     */
                    "application/json": components["schemas"]["Review"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description File too large */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "file_too_large",
                     *       "message": "The file is too large.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input, or code `bad_words` (ask the user to edit the comment) or `image_refused` (to choose another image) */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "bad_words",
                     *       "message": "The comment contains words that are not allowed.",
                     *       "fields": [
                     *         {
                     *           "field": "comment",
                     *           "message": "Contains words that are not allowed."
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Images unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "images_unavailable",
                     *       "message": "Images cannot be used for now. A review without an image still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    report_review: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
                review_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewReviewReport"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_review_image: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                image_key: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The image */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/jpeg": string;
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Images unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "images_unavailable",
                     *       "message": "Images cannot be used for now. A review without an image still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    ask_assistant: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AssistantQuestion"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "message": {
                     *         "id": "90000000-0000-4000-8000-000000000001",
                     *         "author": "assistant",
                     *         "text": "Café Exemple est calme le matin, mais bruyant à midi. Je vous le montre sur la carte.",
                     *         "language": "fr",
                     *         "created_at": "2026-12-12T10:00:00Z"
                     *       },
                     *       "actions": [
                     *         {
                     *           "type": "clear"
                     *         },
                     *         {
                     *           "type": "set_filters",
                     *           "needs": [
                     *             "sensory"
                     *           ],
                     *           "criteria": [],
                     *           "min_score": 6
                     *         },
                     *         {
                     *           "type": "move_map",
                     *           "label": "Tunis",
                     *           "center": {
                     *             "longitude": 10.1815,
                     *             "latitude": 36.8065
                     *           },
                     *           "zoom": 12
                     *         },
                     *         {
                     *           "type": "show_places",
                     *           "establishment_ids": [
                     *             "20000000-0000-4000-8000-000000000001"
                     *           ]
                     *         },
                     *         {
                     *           "type": "focus_place",
                     *           "establishment_id": "20000000-0000-4000-8000-000000000001"
                     *         }
                     *       ],
                     *       "places": [
                     *         {
                     *           "establishment": {
                     *             "id": "20000000-0000-4000-8000-000000000001",
                     *             "name": "Café Exemple",
                     *             "category": "cafe",
                     *             "city": "Tunis",
                     *             "position": {
                     *               "longitude": 10.1815,
                     *               "latitude": 36.8065
                     *             },
                     *             "scores": {
                     *               "overall": 7,
                     *               "mobility": 8,
                     *               "sensory": 6.5,
                     *               "vision": 5,
                     *               "hearing": 7.5
                     *             },
                     *             "is_sample": true,
                     *             "distance_m": null,
                     *             "promo_codes": [
                     *               {
                     *                 "id": "60000000-0000-4000-8000-000000000001",
                     *                 "code": "BIENVENUE10",
                     *                 "description": "10 % sur les boissons chaudes.",
                     *                 "valid_from": "2026-12-01",
                     *                 "valid_until": "2027-01-31"
                     *               }
                     *             ]
                     *           },
                     *           "reasons": [
                     *             "Score autisme / sensoriel : 6,5 sur 10",
                     *             "Calme le matin"
                     *           ],
                     *           "barriers": [
                     *             "Bruyant à midi"
                     *           ]
                     *         }
                     *       ],
                     *       "sources": [
                     *         {
                     *           "type": "review",
                     *           "title": "Café Exemple",
                     *           "text": "Parfait le matin, mais très bruyant à midi.",
                     *           "establishment_id": "20000000-0000-4000-8000-000000000001"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AssistantReply"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    transcribe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_transcribe"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "text": "Je cherche un café calme à Tunis",
                     *       "language": "fr"
                     *     }
                     */
                    "application/json": components["schemas"]["Transcription"];
                };
            };
            /** @description File too large */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "file_too_large",
                     *       "message": "The file is too large.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    speak: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SpeechRequest"];
            };
        };
        responses: {
            /** @description The audio. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "audio/mpeg": string;
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "too_many_requests",
                     *       "message": "Wait before trying again.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_own_establishments: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis",
                     *         "address": "1 rue de l'Exemple",
                     *         "phone": null,
                     *         "description": "Café avec terrasse.",
                     *         "position": {
                     *           "longitude": 10.1815,
                     *           "latitude": 36.8065
                     *         },
                     *         "visible_on_map": true,
                     *         "scores": {
                     *           "overall": 7,
                     *           "mobility": 8,
                     *           "sensory": 6.5,
                     *           "vision": 5,
                     *           "hearing": 7.5
                     *         }
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["BusinessEstablishment"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_own_establishment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "20000000-0000-4000-8000-000000000001",
                     *       "name": "Café Exemple",
                     *       "category": "cafe",
                     *       "city": "Tunis",
                     *       "address": "1 rue de l'Exemple",
                     *       "phone": null,
                     *       "description": "Café avec terrasse.",
                     *       "position": {
                     *         "longitude": 10.1815,
                     *         "latitude": 36.8065
                     *       },
                     *       "visible_on_map": true,
                     *       "scores": {
                     *         "overall": 7,
                     *         "mobility": 8,
                     *         "sensory": 6.5,
                     *         "vision": 5,
                     *         "hearing": 7.5
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["BusinessEstablishment"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    send_opening_request: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OpeningRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "30000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "type": "opening",
                     *       "status": "pending",
                     *       "message": "Nous avons installé une rampe cette année.",
                     *       "rejection_reason": null,
                     *       "sent_on": "2026-12-01",
                     *       "published_on": null
                     *     }
                     */
                    "application/json": components["schemas"]["BusinessRequest"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    send_update_request: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "30000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "type": "update",
                     *       "status": "pending",
                     *       "message": "Menu en braille disponible depuis cette semaine.",
                     *       "rejection_reason": null,
                     *       "sent_on": "2026-12-01",
                     *       "published_on": null
                     *     }
                     */
                    "application/json": components["schemas"]["BusinessRequest"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_own_requests: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
                establishment_id?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "30000000-0000-4000-8000-000000000001",
                     *           "establishment": {
                     *             "id": "20000000-0000-4000-8000-000000000001",
                     *             "name": "Café Exemple",
                     *             "category": "cafe",
                     *             "city": "Tunis"
                     *           },
                     *           "type": "opening",
                     *           "status": "pending",
                     *           "message": "Nous avons installé une rampe cette année.",
                     *           "rejection_reason": null,
                     *           "sent_on": "2026-12-01",
                     *           "published_on": null
                     *         },
                     *         {
                     *           "id": "30000000-0000-4000-8000-000000000002",
                     *           "establishment": {
                     *             "id": "20000000-0000-4000-8000-000000000001",
                     *             "name": "Café Exemple",
                     *             "category": "cafe",
                     *             "city": "Tunis"
                     *           },
                     *           "type": "opening",
                     *           "status": "rejected",
                     *           "message": "Nous avons installé une rampe cette année.",
                     *           "rejection_reason": "L'adresse indiquée n'existe pas.",
                     *           "sent_on": "2026-12-01",
                     *           "published_on": null
                     *         }
                     *       ],
                     *       "total": 2
                     *     }
                     */
                    "application/json": components["schemas"]["Page_BusinessRequest_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_own_request: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "30000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "type": "opening",
                     *       "status": "pending",
                     *       "message": "Nous avons installé une rampe cette année.",
                     *       "rejection_reason": null,
                     *       "sent_on": "2026-12-01",
                     *       "published_on": null
                     *     }
                     */
                    "application/json": components["schemas"]["BusinessRequest"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_report: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request_id": "30000000-0000-4000-8000-000000000001",
                     *       "request_type": "opening",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "published_on": "2026-12-12",
                     *       "scores": [
                     *         {
                     *           "area": "overall",
                     *           "value": 7,
                     *           "reason": "Entrée facile, mais peu d'aide pour les personnes aveugles."
                     *         },
                     *         {
                     *           "area": "mobility",
                     *           "value": 8,
                     *           "reason": "Rampe et tables adaptées. Passage étroit au comptoir."
                     *         },
                     *         {
                     *           "area": "sensory",
                     *           "value": 6.5,
                     *           "reason": "Calme le matin, bruyant à midi."
                     *         },
                     *         {
                     *           "area": "vision",
                     *           "value": 5,
                     *           "reason": "Pas de menu en braille."
                     *         },
                     *         {
                     *           "area": "hearing",
                     *           "value": 7.5,
                     *           "reason": "Communication écrite possible."
                     *         }
                     *       ],
                     *       "criteria": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "table_height",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Plusieurs tables basses en salle.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "spacing",
                     *           "needs": [
                     *             "mobility",
                     *             "vision"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Passage étroit près du comptoir.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "toilet_passage",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": null,
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "sign_language",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "not_met",
                     *           "note": null,
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "written_communication",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "met",
                     *           "note": "Le personnel répond par écrit sur demande.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "visual_alerts",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Les commandes s'affichent sur un écran.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "braille_menu",
                     *           "needs": [
                     *             "vision"
                     *           ],
                     *           "result": "not_met",
                     *           "note": "Pas de menu en braille.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "ambiance",
                     *           "needs": [
                     *             "sensory"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Calme le matin, bruyant à midi.",
                     *           "details": {}
                     *         },
                     *         {
                     *           "criterion": "animal_friendly",
                     *           "needs": [
                     *             "sensory",
                     *             "vision"
                     *           ],
                     *           "result": "met",
                     *           "note": "Chiens d'assistance acceptés.",
                     *           "details": {
                     *             "service_dogs_accepted": true
                     *           }
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["BusinessReport"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_own_reviews: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "70000000-0000-4000-8000-000000000001",
                     *           "author_name": "Amal",
                     *           "stars": 4,
                     *           "comment": "Accueil patient et entrée facile en fauteuil.",
                     *           "image_url": null,
                     *           "created_at": "2026-12-11T14:30:00Z"
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_Review_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_promo_codes: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "id": "60000000-0000-4000-8000-000000000001",
                     *         "code": "BIENVENUE10",
                     *         "description": "10 % sur les boissons chaudes.",
                     *         "valid_from": "2026-12-01",
                     *         "valid_until": "2027-01-31"
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["PromoCode"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    create_promo_code: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                establishment_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewPromoCode"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "60000000-0000-4000-8000-000000000001",
                     *       "code": "BIENVENUE10",
                     *       "description": "10 % sur les boissons chaudes.",
                     *       "valid_from": "2026-12-01",
                     *       "valid_until": "2027-01-31"
                     *     }
                     */
                    "application/json": components["schemas"]["PromoCode"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_own_visits: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "id": "40000000-0000-4000-8000-000000000001",
                     *         "status": "planned",
                     *         "planned_for": "2026-12-10T10:00:00Z",
                     *         "finished_at": null,
                     *         "request_type": "opening",
                     *         "business_message": "Nous avons installé une rampe cette année.",
                     *         "address": "1 rue de l'Exemple",
                     *         "establishment": {
                     *           "id": "20000000-0000-4000-8000-000000000001",
                     *           "name": "Café Exemple",
                     *           "category": "cafe",
                     *           "city": "Tunis"
                     *         }
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["OwnVisit"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    start_own_visit: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "40000000-0000-4000-8000-000000000001",
                     *       "request_id": "30000000-0000-4000-8000-000000000001",
                     *       "status": "in_progress",
                     *       "auditor": {
                     *         "id": "10000000-0000-4000-8000-000000000002",
                     *         "display_name": "Auditeur Exemple"
                     *       },
                     *       "planned_for": "2026-12-10T10:00:00Z",
                     *       "started_at": "2026-12-10T10:05:00Z",
                     *       "finished_at": null,
                     *       "confirmed_at": null,
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [
                     *         "table_height",
                     *         "spacing",
                     *         "toilet_passage",
                     *         "sign_language",
                     *         "written_communication",
                     *         "visual_alerts",
                     *         "braille_menu",
                     *         "ambiance",
                     *         "animal_friendly"
                     *       ],
                     *       "scores": []
                     *     }
                     */
                    "application/json": components["schemas"]["AuditDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_audit_as_association: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "40000000-0000-4000-8000-000000000001",
                     *       "request_id": "30000000-0000-4000-8000-000000000001",
                     *       "status": "in_progress",
                     *       "auditor": {
                     *         "id": "10000000-0000-4000-8000-000000000002",
                     *         "display_name": "Auditeur Exemple"
                     *       },
                     *       "planned_for": "2026-12-10T10:00:00Z",
                     *       "started_at": "2026-12-10T10:05:00Z",
                     *       "finished_at": null,
                     *       "confirmed_at": null,
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [
                     *         "table_height",
                     *         "spacing",
                     *         "toilet_passage",
                     *         "sign_language",
                     *         "written_communication",
                     *         "visual_alerts",
                     *         "braille_menu",
                     *         "ambiance",
                     *         "animal_friendly"
                     *       ],
                     *       "scores": []
                     *     }
                     */
                    "application/json": components["schemas"]["AuditDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_audit_messages_as_association: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "id": "50000000-0000-4000-8000-000000000001",
                     *         "author": "auditor",
                     *         "text": "Il y a une rampe à l'entrée, elle est large.",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:00Z"
                     *       },
                     *       {
                     *         "id": "50000000-0000-4000-8000-000000000002",
                     *         "author": "chatbot",
                     *         "text": "C'est noté pour la rampe. Les tables sont-elles accessibles en fauteuil ?",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:03Z"
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["AuditMessage"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    send_audit_message_as_association: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewAuditMessage"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "auditor_message": {
                     *         "id": "50000000-0000-4000-8000-000000000001",
                     *         "author": "auditor",
                     *         "text": "Il y a une rampe à l'entrée, elle est large.",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:00Z"
                     *       },
                     *       "chatbot_message": {
                     *         "id": "50000000-0000-4000-8000-000000000002",
                     *         "author": "chatbot",
                     *         "text": "C'est noté pour la rampe. Les tables sont-elles accessibles en fauteuil ?",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:03Z"
                     *       },
                     *       "recorded_evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [
                     *         "table_height",
                     *         "spacing",
                     *         "toilet_passage",
                     *         "sign_language",
                     *         "written_communication",
                     *         "visual_alerts",
                     *         "braille_menu",
                     *         "ambiance",
                     *         "animal_friendly"
                     *       ],
                     *       "suggested_questions": [
                     *         "Est-ce que je peux venir avec mon chien d'assistance ?"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AuditReply"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    save_evidence_as_association: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
                criterion: components["schemas"]["CriterionCode"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EvidenceChange"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "criterion": "animal_friendly",
                     *       "needs": [
                     *         "sensory",
                     *         "vision"
                     *       ],
                     *       "result": "met",
                     *       "note": "Chiens d'assistance acceptés.",
                     *       "details": {
                     *         "service_dogs_accepted": true
                     *       },
                     *       "id": "80000000-0000-4000-8000-000000000010",
                     *       "source_message_id": null,
                     *       "updated_at": "2026-12-10T10:30:00Z"
                     *     }
                     */
                    "application/json": components["schemas"]["Evidence"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    suggest_scores_as_association: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "area": "overall",
                     *         "suggested_value": 7,
                     *         "confirmed_value": null,
                     *         "reason": "Entrée facile, mais peu d'aide pour les personnes aveugles.",
                     *         "criteria": [
                     *           "wheelchair_ramps",
                     *           "table_height",
                     *           "spacing",
                     *           "toilet_passage",
                     *           "sign_language",
                     *           "written_communication",
                     *           "visual_alerts",
                     *           "braille_menu",
                     *           "ambiance",
                     *           "animal_friendly"
                     *         ]
                     *       },
                     *       {
                     *         "area": "mobility",
                     *         "suggested_value": 8,
                     *         "confirmed_value": null,
                     *         "reason": "Rampe et tables adaptées. Passage étroit au comptoir.",
                     *         "criteria": [
                     *           "wheelchair_ramps",
                     *           "table_height",
                     *           "spacing",
                     *           "toilet_passage"
                     *         ]
                     *       },
                     *       {
                     *         "area": "sensory",
                     *         "suggested_value": 6.5,
                     *         "confirmed_value": null,
                     *         "reason": "Calme le matin, bruyant à midi.",
                     *         "criteria": [
                     *           "ambiance",
                     *           "animal_friendly"
                     *         ]
                     *       },
                     *       {
                     *         "area": "vision",
                     *         "suggested_value": 5,
                     *         "confirmed_value": null,
                     *         "reason": "Pas de menu en braille.",
                     *         "criteria": [
                     *           "spacing",
                     *           "braille_menu",
                     *           "animal_friendly"
                     *         ]
                     *       },
                     *       {
                     *         "area": "hearing",
                     *         "suggested_value": 7.5,
                     *         "confirmed_value": null,
                     *         "reason": "Communication écrite possible.",
                     *         "criteria": [
                     *           "sign_language",
                     *           "written_communication",
                     *           "visual_alerts"
                     *         ]
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["SuggestedScore"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_accounts: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
                role?: components["schemas"]["Role"] | null;
                has_pending_request?: boolean | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "10000000-0000-4000-8000-000000000001",
                     *           "email": "cafe@example.com",
                     *           "display_name": "Café Exemple",
                     *           "role": "business",
                     *           "language": "fr",
                     *           "created_at": "2026-12-01T09:00:00Z",
                     *           "establishment_count": 1,
                     *           "pending_request_count": 1
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_AdminAccount_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    create_association_account: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewAssociationAccount"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "account": {
                     *         "id": "10000000-0000-4000-8000-000000000003",
                     *         "email": "membre@example.com",
                     *         "display_name": "Membre Exemple",
                     *         "role": "association",
                     *         "language": "fr"
                     *       },
                     *       "password": "only-an-exam-ple2"
                     *     }
                     */
                    "application/json": components["schemas"]["AccountWithPassword"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    renew_association_password: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "account": {
                     *         "id": "10000000-0000-4000-8000-000000000003",
                     *         "email": "membre@example.com",
                     *         "display_name": "Membre Exemple",
                     *         "role": "association",
                     *         "language": "fr"
                     *       },
                     *       "password": "only-an-exam-ple2"
                     *     }
                     */
                    "application/json": components["schemas"]["AccountWithPassword"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "10000000-0000-4000-8000-000000000001",
                     *       "email": "cafe@example.com",
                     *       "display_name": "Café Exemple",
                     *       "role": "business",
                     *       "language": "fr",
                     *       "created_at": "2026-12-01T09:00:00Z",
                     *       "establishment_count": 1,
                     *       "pending_request_count": 1,
                     *       "establishments": [
                     *         {
                     *           "id": "20000000-0000-4000-8000-000000000001",
                     *           "name": "Café Exemple",
                     *           "category": "cafe",
                     *           "city": "Tunis",
                     *           "visible_on_map": false,
                     *           "latest_request_status": "pending"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AdminAccountDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_requests: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
                status?: components["schemas"]["RequestStatus"] | null;
                type?: components["schemas"]["RequestType"] | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "30000000-0000-4000-8000-000000000001",
                     *           "establishment": {
                     *             "id": "20000000-0000-4000-8000-000000000001",
                     *             "name": "Café Exemple",
                     *             "category": "cafe",
                     *             "city": "Tunis"
                     *           },
                     *           "business": {
                     *             "id": "10000000-0000-4000-8000-000000000001",
                     *             "display_name": "Café Exemple",
                     *             "email": "cafe@example.com"
                     *           },
                     *           "type": "opening",
                     *           "status": "visit_planned",
                     *           "created_at": "2026-12-01T09:10:00Z",
                     *           "updated_at": "2026-12-02T08:00:00Z"
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_AdminRequest_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_request: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "30000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis",
                     *         "address": "1 rue de l'Exemple",
                     *         "phone": null,
                     *         "description": "Café avec terrasse.",
                     *         "position": {
                     *           "longitude": 10.1815,
                     *           "latitude": 36.8065
                     *         },
                     *         "visible_on_map": false,
                     *         "owner_id": "10000000-0000-4000-8000-000000000001"
                     *       },
                     *       "business": {
                     *         "id": "10000000-0000-4000-8000-000000000001",
                     *         "display_name": "Café Exemple",
                     *         "email": "cafe@example.com"
                     *       },
                     *       "type": "opening",
                     *       "status": "visit_planned",
                     *       "created_at": "2026-12-01T09:10:00Z",
                     *       "updated_at": "2026-12-02T08:00:00Z",
                     *       "message": "Nous avons installé une rampe cette année.",
                     *       "rejection_reason": null,
                     *       "published_at": null,
                     *       "audit": {
                     *         "id": "40000000-0000-4000-8000-000000000001",
                     *         "request_id": "30000000-0000-4000-8000-000000000001",
                     *         "status": "planned",
                     *         "auditor": {
                     *           "id": "10000000-0000-4000-8000-000000000002",
                     *           "display_name": "Auditeur Exemple"
                     *         },
                     *         "planned_for": "2026-12-10T10:00:00Z",
                     *         "started_at": null,
                     *         "finished_at": null,
                     *         "confirmed_at": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminRequestDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    change_request_status: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StatusChange"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "30000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis",
                     *         "address": "1 rue de l'Exemple",
                     *         "phone": null,
                     *         "description": "Café avec terrasse.",
                     *         "position": {
                     *           "longitude": 10.1815,
                     *           "latitude": 36.8065
                     *         },
                     *         "visible_on_map": false,
                     *         "owner_id": "10000000-0000-4000-8000-000000000001"
                     *       },
                     *       "business": {
                     *         "id": "10000000-0000-4000-8000-000000000001",
                     *         "display_name": "Café Exemple",
                     *         "email": "cafe@example.com"
                     *       },
                     *       "type": "opening",
                     *       "status": "visit_planned",
                     *       "created_at": "2026-12-01T09:10:00Z",
                     *       "updated_at": "2026-12-02T08:00:00Z",
                     *       "message": "Nous avons installé une rampe cette année.",
                     *       "rejection_reason": null,
                     *       "published_at": null,
                     *       "audit": {
                     *         "id": "40000000-0000-4000-8000-000000000001",
                     *         "request_id": "30000000-0000-4000-8000-000000000001",
                     *         "status": "planned",
                     *         "auditor": {
                     *           "id": "10000000-0000-4000-8000-000000000002",
                     *           "display_name": "Auditeur Exemple"
                     *         },
                     *         "planned_for": "2026-12-10T10:00:00Z",
                     *         "started_at": null,
                     *         "finished_at": null,
                     *         "confirmed_at": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminRequestDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    start_audit: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StartAudit"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "40000000-0000-4000-8000-000000000001",
                     *       "request_id": "30000000-0000-4000-8000-000000000001",
                     *       "status": "in_progress",
                     *       "auditor": {
                     *         "id": "10000000-0000-4000-8000-000000000002",
                     *         "display_name": "Auditeur Exemple"
                     *       },
                     *       "planned_for": "2026-12-10T10:00:00Z",
                     *       "started_at": "2026-12-10T10:05:00Z",
                     *       "finished_at": null,
                     *       "confirmed_at": null,
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [
                     *         "table_height",
                     *         "spacing",
                     *         "toilet_passage",
                     *         "sign_language",
                     *         "written_communication",
                     *         "visual_alerts",
                     *         "braille_menu",
                     *         "ambiance",
                     *         "animal_friendly"
                     *       ],
                     *       "scores": []
                     *     }
                     */
                    "application/json": components["schemas"]["AuditDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_audit: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "40000000-0000-4000-8000-000000000001",
                     *       "request_id": "30000000-0000-4000-8000-000000000001",
                     *       "status": "in_progress",
                     *       "auditor": {
                     *         "id": "10000000-0000-4000-8000-000000000002",
                     *         "display_name": "Auditeur Exemple"
                     *       },
                     *       "planned_for": "2026-12-10T10:00:00Z",
                     *       "started_at": "2026-12-10T10:05:00Z",
                     *       "finished_at": null,
                     *       "confirmed_at": null,
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [
                     *         "table_height",
                     *         "spacing",
                     *         "toilet_passage",
                     *         "sign_language",
                     *         "written_communication",
                     *         "visual_alerts",
                     *         "braille_menu",
                     *         "ambiance",
                     *         "animal_friendly"
                     *       ],
                     *       "scores": []
                     *     }
                     */
                    "application/json": components["schemas"]["AuditDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_audit_messages: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "id": "50000000-0000-4000-8000-000000000001",
                     *         "author": "auditor",
                     *         "text": "Il y a une rampe à l'entrée, elle est large.",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:00Z"
                     *       },
                     *       {
                     *         "id": "50000000-0000-4000-8000-000000000002",
                     *         "author": "chatbot",
                     *         "text": "C'est noté pour la rampe. Les tables sont-elles accessibles en fauteuil ?",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:03Z"
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["AuditMessage"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    send_audit_message: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewAuditMessage"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "auditor_message": {
                     *         "id": "50000000-0000-4000-8000-000000000001",
                     *         "author": "auditor",
                     *         "text": "Il y a une rampe à l'entrée, elle est large.",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:00Z"
                     *       },
                     *       "chatbot_message": {
                     *         "id": "50000000-0000-4000-8000-000000000002",
                     *         "author": "chatbot",
                     *         "text": "C'est noté pour la rampe. Les tables sont-elles accessibles en fauteuil ?",
                     *         "language": "fr",
                     *         "created_at": "2026-12-10T10:07:03Z"
                     *       },
                     *       "recorded_evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [
                     *         "table_height",
                     *         "spacing",
                     *         "toilet_passage",
                     *         "sign_language",
                     *         "written_communication",
                     *         "visual_alerts",
                     *         "braille_menu",
                     *         "ambiance",
                     *         "animal_friendly"
                     *       ],
                     *       "suggested_questions": [
                     *         "Est-ce que je peux venir avec mon chien d'assistance ?"
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AuditReply"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    save_evidence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
                criterion: components["schemas"]["CriterionCode"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EvidenceChange"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "criterion": "animal_friendly",
                     *       "needs": [
                     *         "sensory",
                     *         "vision"
                     *       ],
                     *       "result": "met",
                     *       "note": "Chiens d'assistance acceptés.",
                     *       "details": {
                     *         "service_dogs_accepted": true
                     *       },
                     *       "id": "80000000-0000-4000-8000-000000000010",
                     *       "source_message_id": null,
                     *       "updated_at": "2026-12-10T10:30:00Z"
                     *     }
                     */
                    "application/json": components["schemas"]["Evidence"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    suggest_scores: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example [
                     *       {
                     *         "area": "overall",
                     *         "suggested_value": 7,
                     *         "confirmed_value": null,
                     *         "reason": "Entrée facile, mais peu d'aide pour les personnes aveugles.",
                     *         "criteria": [
                     *           "wheelchair_ramps",
                     *           "table_height",
                     *           "spacing",
                     *           "toilet_passage",
                     *           "sign_language",
                     *           "written_communication",
                     *           "visual_alerts",
                     *           "braille_menu",
                     *           "ambiance",
                     *           "animal_friendly"
                     *         ]
                     *       },
                     *       {
                     *         "area": "mobility",
                     *         "suggested_value": 8,
                     *         "confirmed_value": null,
                     *         "reason": "Rampe et tables adaptées. Passage étroit au comptoir.",
                     *         "criteria": [
                     *           "wheelchair_ramps",
                     *           "table_height",
                     *           "spacing",
                     *           "toilet_passage"
                     *         ]
                     *       },
                     *       {
                     *         "area": "sensory",
                     *         "suggested_value": 6.5,
                     *         "confirmed_value": null,
                     *         "reason": "Calme le matin, bruyant à midi.",
                     *         "criteria": [
                     *           "ambiance",
                     *           "animal_friendly"
                     *         ]
                     *       },
                     *       {
                     *         "area": "vision",
                     *         "suggested_value": 5,
                     *         "confirmed_value": null,
                     *         "reason": "Pas de menu en braille.",
                     *         "criteria": [
                     *           "spacing",
                     *           "braille_menu",
                     *           "animal_friendly"
                     *         ]
                     *       },
                     *       {
                     *         "area": "hearing",
                     *         "suggested_value": 7.5,
                     *         "confirmed_value": null,
                     *         "reason": "Communication écrite possible.",
                     *         "criteria": [
                     *           "sign_language",
                     *           "written_communication",
                     *           "visual_alerts"
                     *         ]
                     *       }
                     *     ]
                     */
                    "application/json": components["schemas"]["SuggestedScore"][];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description AI unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "ai_unavailable",
                     *       "message": "The AI is not available. The rest of the app still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    confirm_scores: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                audit_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ScoreConfirmation"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "40000000-0000-4000-8000-000000000001",
                     *       "request_id": "30000000-0000-4000-8000-000000000001",
                     *       "status": "confirmed",
                     *       "auditor": {
                     *         "id": "10000000-0000-4000-8000-000000000002",
                     *         "display_name": "Auditeur Exemple"
                     *       },
                     *       "planned_for": "2026-12-10T10:00:00Z",
                     *       "started_at": "2026-12-10T10:05:00Z",
                     *       "finished_at": "2026-12-10T11:00:00Z",
                     *       "confirmed_at": "2026-12-12T09:00:00Z",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "evidence": [
                     *         {
                     *           "criterion": "wheelchair_ramps",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Rampe large à l'entrée principale.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000001",
                     *           "source_message_id": "50000000-0000-4000-8000-000000000001",
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "table_height",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": "Plusieurs tables basses en salle.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000002",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "spacing",
                     *           "needs": [
                     *             "mobility",
                     *             "vision"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Passage étroit près du comptoir.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000003",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "toilet_passage",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "result": "met",
                     *           "note": null,
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000004",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "sign_language",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "not_met",
                     *           "note": null,
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000005",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "written_communication",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "met",
                     *           "note": "Le personnel répond par écrit sur demande.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000006",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "visual_alerts",
                     *           "needs": [
                     *             "hearing"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Les commandes s'affichent sur un écran.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000007",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "braille_menu",
                     *           "needs": [
                     *             "vision"
                     *           ],
                     *           "result": "not_met",
                     *           "note": "Pas de menu en braille.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000008",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "ambiance",
                     *           "needs": [
                     *             "sensory"
                     *           ],
                     *           "result": "partly_met",
                     *           "note": "Calme le matin, bruyant à midi.",
                     *           "details": {},
                     *           "id": "80000000-0000-4000-8000-000000000009",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         },
                     *         {
                     *           "criterion": "animal_friendly",
                     *           "needs": [
                     *             "sensory",
                     *             "vision"
                     *           ],
                     *           "result": "met",
                     *           "note": "Chiens d'assistance acceptés.",
                     *           "details": {
                     *             "service_dogs_accepted": true
                     *           },
                     *           "id": "80000000-0000-4000-8000-000000000010",
                     *           "source_message_id": null,
                     *           "updated_at": "2026-12-10T10:30:00Z"
                     *         }
                     *       ],
                     *       "missing_criteria": [],
                     *       "scores": [
                     *         {
                     *           "area": "overall",
                     *           "suggested_value": 7,
                     *           "confirmed_value": 7,
                     *           "reason": "Entrée facile, mais peu d'aide pour les personnes aveugles.",
                     *           "criteria": [
                     *             "wheelchair_ramps",
                     *             "table_height",
                     *             "spacing",
                     *             "toilet_passage",
                     *             "sign_language",
                     *             "written_communication",
                     *             "visual_alerts",
                     *             "braille_menu",
                     *             "ambiance",
                     *             "animal_friendly"
                     *           ]
                     *         },
                     *         {
                     *           "area": "mobility",
                     *           "suggested_value": 8,
                     *           "confirmed_value": 8,
                     *           "reason": "Rampe et tables adaptées. Passage étroit au comptoir.",
                     *           "criteria": [
                     *             "wheelchair_ramps",
                     *             "table_height",
                     *             "spacing",
                     *             "toilet_passage"
                     *           ]
                     *         },
                     *         {
                     *           "area": "sensory",
                     *           "suggested_value": 6.5,
                     *           "confirmed_value": 6.5,
                     *           "reason": "Calme le matin, bruyant à midi.",
                     *           "criteria": [
                     *             "ambiance",
                     *             "animal_friendly"
                     *           ]
                     *         },
                     *         {
                     *           "area": "vision",
                     *           "suggested_value": 5,
                     *           "confirmed_value": 5,
                     *           "reason": "Pas de menu en braille.",
                     *           "criteria": [
                     *             "spacing",
                     *             "braille_menu",
                     *             "animal_friendly"
                     *           ]
                     *         },
                     *         {
                     *           "area": "hearing",
                     *           "suggested_value": 7.5,
                     *           "confirmed_value": 7.5,
                     *           "reason": "Communication écrite possible.",
                     *           "criteria": [
                     *             "sign_language",
                     *             "written_communication",
                     *             "visual_alerts"
                     *           ]
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AuditDetails"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_admin_reviews: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
                /** @description `reported`: visible reviews with a report not handled yet. */
                show?: components["schemas"]["ReviewFilter"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "70000000-0000-4000-8000-000000000001",
                     *           "author_name": "Amal",
                     *           "stars": 4,
                     *           "comment": "Accueil patient et entrée facile en fauteuil.",
                     *           "image_url": null,
                     *           "created_at": "2026-12-11T14:30:00Z",
                     *           "establishment": {
                     *             "id": "20000000-0000-4000-8000-000000000001",
                     *             "name": "Café Exemple",
                     *             "category": "cafe",
                     *             "city": "Tunis"
                     *           },
                     *           "status": "visible",
                     *           "reports": [
                     *             {
                     *               "reason": "Ce commentaire donne le nom d'un employé.",
                     *               "created_at": "2026-12-12T09:00:00Z",
                     *               "handled": false
                     *             }
                     *           ]
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_AdminReview_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    moderate_review: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                review_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReviewDecision"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "70000000-0000-4000-8000-000000000001",
                     *       "author_name": "Amal",
                     *       "stars": 4,
                     *       "comment": "Accueil patient et entrée facile en fauteuil.",
                     *       "image_url": null,
                     *       "created_at": "2026-12-11T14:30:00Z",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "status": "visible",
                     *       "reports": [
                     *         {
                     *           "reason": "Ce commentaire donne le nom d'un employé.",
                     *           "created_at": "2026-12-12T09:00:00Z",
                     *           "handled": false
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AdminReview"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_admin_review_image: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                review_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The image */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/jpeg": string;
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Images unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "images_unavailable",
                     *       "message": "Images cannot be used for now. A review without an image still works.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_alerts: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
                show?: components["schemas"]["AlertFilter"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "71000000-0000-4000-8000-000000000001",
                     *           "establishment": {
                     *             "id": "20000000-0000-4000-8000-000000000001",
                     *             "name": "Café Exemple",
                     *             "category": "cafe",
                     *             "city": "Tunis"
                     *           },
                     *           "business": {
                     *             "id": "10000000-0000-4000-8000-000000000001",
                     *             "display_name": "Café Exemple",
                     *             "email": "cafe@example.com"
                     *           },
                     *           "kind": "recurring_issue",
                     *           "issue": "toilets",
                     *           "priority": "high",
                     *           "status": "new",
                     *           "facts": {
                     *             "people": 2,
                     *             "days": 90,
                     *             "contradicts": [
                     *               "toilet_passage"
                     *             ],
                     *             "recent_average": null,
                     *             "previous_average": null,
                     *             "previous_count": null,
                     *             "chance": null
                     *           },
                     *           "reviews": [
                     *             {
                     *               "id": "70000000-0000-4000-8000-000000000001",
                     *               "author_name": "Amal",
                     *               "stars": 2,
                     *               "comment": "Bon café. Les toilettes étaient fermées.",
                     *               "excerpt": "Les toilettes étaient fermées",
                     *               "created_at": "2026-12-11T14:30:00Z",
                     *               "status": "visible"
                     *             }
                     *           ],
                     *           "note": null,
                     *           "created_at": "2026-12-11T14:30:01Z",
                     *           "latest_review_at": "2026-12-11T14:30:00Z",
                     *           "closed_at": null,
                     *           "request_id": null
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_Alert_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    analyse_reviews: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "places": 45,
                     *       "new_alerts": 2
                     *     }
                     */
                    "application/json": components["schemas"]["AnalysisResult"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    change_alert: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                alert_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AlertChange"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "71000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "business": {
                     *         "id": "10000000-0000-4000-8000-000000000001",
                     *         "display_name": "Café Exemple",
                     *         "email": "cafe@example.com"
                     *       },
                     *       "kind": "recurring_issue",
                     *       "issue": "toilets",
                     *       "priority": "high",
                     *       "status": "new",
                     *       "facts": {
                     *         "people": 2,
                     *         "days": 90,
                     *         "contradicts": [
                     *           "toilet_passage"
                     *         ],
                     *         "recent_average": null,
                     *         "previous_average": null,
                     *         "previous_count": null,
                     *         "chance": null
                     *       },
                     *       "reviews": [
                     *         {
                     *           "id": "70000000-0000-4000-8000-000000000001",
                     *           "author_name": "Amal",
                     *           "stars": 2,
                     *           "comment": "Bon café. Les toilettes étaient fermées.",
                     *           "excerpt": "Les toilettes étaient fermées",
                     *           "created_at": "2026-12-11T14:30:00Z",
                     *           "status": "visible"
                     *         }
                     *       ],
                     *       "note": null,
                     *       "created_at": "2026-12-11T14:30:01Z",
                     *       "latest_review_at": "2026-12-11T14:30:00Z",
                     *       "closed_at": null,
                     *       "request_id": null
                     *     }
                     */
                    "application/json": components["schemas"]["Alert"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    request_visit: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                alert_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "71000000-0000-4000-8000-000000000001",
                     *       "establishment": {
                     *         "id": "20000000-0000-4000-8000-000000000001",
                     *         "name": "Café Exemple",
                     *         "category": "cafe",
                     *         "city": "Tunis"
                     *       },
                     *       "business": {
                     *         "id": "10000000-0000-4000-8000-000000000001",
                     *         "display_name": "Café Exemple",
                     *         "email": "cafe@example.com"
                     *       },
                     *       "kind": "recurring_issue",
                     *       "issue": "toilets",
                     *       "priority": "high",
                     *       "status": "new",
                     *       "facts": {
                     *         "people": 2,
                     *         "days": 90,
                     *         "contradicts": [
                     *           "toilet_passage"
                     *         ],
                     *         "recent_average": null,
                     *         "previous_average": null,
                     *         "previous_count": null,
                     *         "chance": null
                     *       },
                     *       "reviews": [
                     *         {
                     *           "id": "70000000-0000-4000-8000-000000000001",
                     *           "author_name": "Amal",
                     *           "stars": 2,
                     *           "comment": "Bon café. Les toilettes étaient fermées.",
                     *           "excerpt": "Les toilettes étaient fermées",
                     *           "created_at": "2026-12-11T14:30:00Z",
                     *           "status": "visible"
                     *         }
                     *       ],
                     *       "note": null,
                     *       "created_at": "2026-12-11T14:30:01Z",
                     *       "latest_review_at": "2026-12-11T14:30:00Z",
                     *       "closed_at": null,
                     *       "request_id": null
                     *     }
                     */
                    "application/json": components["schemas"]["Alert"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_found",
                     *       "message": "No such item.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not possible in the current state */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "conflict",
                     *       "message": "The current status does not allow this.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    get_chat_insights: {
        parameters: {
            query?: {
                days?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "days": 30,
                     *       "messages": 42,
                     *       "conversations": 17,
                     *       "unanswered": 3,
                     *       "needs": [
                     *         {
                     *           "name": "mobility",
                     *           "count": 21
                     *         },
                     *         {
                     *           "name": "hearing",
                     *           "count": 6
                     *         }
                     *       ],
                     *       "topics": [
                     *         {
                     *           "name": "search",
                     *           "count": 30
                     *         },
                     *         {
                     *           "name": "practical",
                     *           "count": 12
                     *         }
                     *       ],
                     *       "categories": [
                     *         {
                     *           "name": "cafe",
                     *           "count": 14
                     *         }
                     *       ],
                     *       "cities": [
                     *         {
                     *           "name": "Tunis",
                     *           "count": 11
                     *         }
                     *       ],
                     *       "languages": [
                     *         {
                     *           "name": "fr",
                     *           "count": 25
                     *         },
                     *         {
                     *           "name": "aeb-Latn",
                     *           "count": 17
                     *         }
                     *       ],
                     *       "per_day": [
                     *         {
                     *           "day": "2026-12-12",
                     *           "count": 42
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ChatInsights"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    list_chat_records: {
        parameters: {
            query?: {
                days?: number;
                limit?: number;
                offset?: number;
                need?: components["schemas"]["VisitorNeed"] | null;
                topic?: components["schemas"]["ChatTopic"] | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "items": [
                     *         {
                     *           "id": "72000000-0000-4000-8000-000000000001",
                     *           "conversation_id": "73000000-0000-4000-8000-000000000001",
                     *           "question": "Un café accessible en fauteuil à Tunis ?",
                     *           "answer": "Le Café Exemple convient : l'entrée est de plain-pied.",
                     *           "language": "fr",
                     *           "needs": [
                     *             "mobility"
                     *           ],
                     *           "category": "cafe",
                     *           "city": "Tunis",
                     *           "topic": "search",
                     *           "created_at": "2026-12-12T14:30:00Z"
                     *         }
                     *       ],
                     *       "total": 1
                     *     }
                     */
                    "application/json": components["schemas"]["Page_ChatRecord_"];
                };
            };
            /** @description Not logged in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "not_logged_in",
                     *       "message": "Log in to use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Not allowed for this account */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "forbidden",
                     *       "message": "This account cannot use this route.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid input */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "invalid_input",
                     *       "message": "Some fields are invalid.",
                     *       "fields": []
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
}

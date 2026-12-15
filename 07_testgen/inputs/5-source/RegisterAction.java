// RegisterAction.java（抜粋）: validation.xml では書けない業務ルールと、画面遷移の分岐
package jp.example.hr.action;

public class RegisterAction extends DispatchAction {

    /** 確認ボタン */
    public ActionForward confirm(ActionMapping mapping, ActionForm form,
                                 HttpServletRequest request, HttpServletResponse response) {
        EmployeeForm f = (EmployeeForm) form;
        ActionMessages errors = validateBusiness(f);
        if (!errors.isEmpty()) {
            saveErrors(request, errors);
            return mapping.findForward("input");
        }
        return mapping.findForward("confirm");
    }

    /** 戻るボタン（入力内容はフォームに残る） */
    public ActionForward back(ActionMapping mapping, ActionForm form,
                              HttpServletRequest request, HttpServletResponse response) {
        return mapping.findForward("input");
    }

    /** 登録ボタン */
    public ActionForward register(ActionMapping mapping, ActionForm form,
                                  HttpServletRequest request, HttpServletResponse response) {
        EmployeeForm f = (EmployeeForm) form;
        employeeDao.insert(f.toEntity());
        request.setAttribute("message", "登録が完了しました。社員番号: " + f.getEmpNo());
        return mapping.findForward("complete");
    }

    private ActionMessages validateBusiness(EmployeeForm f) {
        ActionMessages errors = new ActionMessages();

        // BR-01: 社員番号の重複
        if (employeeDao.exists(f.getEmpNo())) {
            errors.add("empNo", new ActionMessage("errors.duplicate.empNo"));
        }

        // 設計書に無いルール: 契約社員(2)・派遣(3)は契約終了日が必須
        if (!"1".equals(f.getEmpType())) {
            if (StringUtils.isEmpty(f.getContractEnd())) {
                errors.add("contractEnd", new ActionMessage("errors.required", "契約終了日"));
            } else if (!DateUtils.isValid(f.getContractEnd(), "yyyy/MM/dd")) {
                errors.add("contractEnd", new ActionMessage("errors.date", "契約終了日"));
            }
        }
        return errors;
    }
}
